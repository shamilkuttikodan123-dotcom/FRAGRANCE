from decimal import Decimal
from collections import defaultdict

from django.db.models import Sum
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny
from .models import (
    Order,
    OrderAddress,
    OrderItem,
    OrderStatusHistory
)
from .serializers import (
    CheckoutSerializer,
    PlaceOrderSerializer,
    RazorpayPaymentVerificationSerializer,
   
)
from rest_framework import serializers
from collections import defaultdict
from user_side.cart.models import Cart
from user_side.Address_book.models import Address
from user_side.checkout.product_service import update_primary_variant_after_stock_change
from admin_side.products.models import Product, ProductSize
from user_side.authentication.permission import IsCustomUser
from datetime import timedelta
from django.utils import timezone
from django.conf import settings
from django.db import transaction
import razorpay
from admin_side.coupons.models import Coupon
from .models import AppliedCoupon
from .coupons_utils import (
    validate_coupon,
    consume_coupon_for_order,
    allocate_coupon_discount,
    CouponError,
    money
)
razorpay_client = razorpay.Client(
    auth=(
        settings.RAZORPAY_KEY_ID,
        settings.RAZORPAY_KEY_SECRET
    )
)





def get_pending_razorpay_order(user):

    return Order.objects.filter(
        user=user,
        payment_method='RAZORPAY',
        payment_status__in=['Pending', 'Failed'],
        order_status='Pending',
        reservation_status=Order.ReservationStatus.RESERVED
    ).exclude(
        razorpay_order_id__isnull=True
    ).exclude(
        razorpay_order_id=''
    ).order_by('-created_at').first()




def get_remaining_payable_items(order):

    return order.items.filter(
        payment_status__in=['Pending', 'Failed']
    ).exclude(
        status='Cancelled'
    )
def get_remaining_payable_amount(order):
    return money(order.total_amount)


def update_order_payment_status(order):
  
    # Parent order becomes Paid only when every non-cancelled
    # item has been paid.
   
    remaining_items = order.items.exclude(
        status='Cancelled'
    )

    if not remaining_items.exists():
        return

    if not remaining_items.exclude(
        payment_status='Paid'
    ).exists():
        order.payment_status = 'Paid'

    elif remaining_items.filter(
        payment_status='Failed'
    ).exists():
        order.payment_status = 'Failed'

    else:
        order.payment_status = 'Pending'

    order.save(update_fields=[
        'payment_status',
        'updated_at'
    ])


def get_razorpay_payment_data(order, amount=None):
    if amount is None:
        amount = get_remaining_payable_amount(order)

    return {
        'order_id': order.id,
        'order_number': order.order_number,
        'razorpay_order_id': order.razorpay_order_id,
        'razorpay_key_id': settings.RAZORPAY_KEY_ID,
        'amount': int(amount * Decimal('100')),
        'currency': 'INR',
        'payment_status': order.payment_status,
        'reservation_status': order.reservation_status,
    }




def apply_coupon_to_order(
    user,
    order,
    subtotal_amount,
    discount_amount,
    shipping_fee,
    wallet_deduction=Decimal('0.00')
):
    
    # Consume the applied coupon and calculate the final order amount.

    # Must be called inside the order creation transaction.


    eligible_amount = money(
        subtotal_amount - discount_amount
    )

    try:
        coupon_discount = consume_coupon_for_order(
            user=user,
            eligible_amount=eligible_amount,
            order=order
        )

    except CouponError as error:
        raise serializers.ValidationError({
            'coupon': str(error)
        })

    total_amount = money(
        eligible_amount
        - coupon_discount
        + shipping_fee
        - wallet_deduction
    )

    if total_amount <= 0:
        raise serializers.ValidationError({
            'total_amount': 'Invalid order amount.'
        })

    order.total_amount = total_amount

    order.save(
        update_fields=[
            'coupon',
            'coupon_discount_amount',
            'total_amount',
            'updated_at'
        ]
    )

    return coupon_discount

# CHECKOUT DETAILS API
class CheckoutDetailsAPIView(APIView):

    permission_classes = [IsCustomUser]

    def get(self, request):

        try:

            # 1. Find active Razorpay payment

            pending_order = get_pending_razorpay_order(
                request.user
            )

            pending_payment = (
                get_razorpay_payment_data(pending_order)
                if pending_order
                else None
            )

            # 2. Get user cart

            cart = Cart.objects.filter(
                user=request.user
            ).first()

            # 3. Cart does not exist

            if not cart:

                if pending_payment:

                    return Response(
                        {
                            'success': True,
                            'message': 'Pending payment found.',
                            'data': {
                                'pending_payment': pending_payment
                            }
                        },
                        status=status.HTTP_200_OK
                    )

                return Response(
                    {
                        'success': False,
                        'message': 'Your cart is empty.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 4. Serialize checkout details

            serializer = CheckoutSerializer(
                cart,
                context={
                    'request': request
                }
            )

            # 5. Add pending payment to checkout response

            checkout_data = serializer.data

            checkout_data['pending_payment'] = pending_payment

            return Response(
                {
                    'success': True,
                    'message': 'Checkout details fetched successfully.',
                    'data': checkout_data
                },
                status=status.HTTP_200_OK
            )

        except Exception:

            import logging

            logger = logging.getLogger(__name__)

            logger.exception(
                'Checkout details fetching failed.'
            )

            return Response(
                {
                    'success': False,
                    'message': 'Unable to load checkout details.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )





class ApplyCouponAPIView(APIView):

    permission_classes = [IsCustomUser]

    def post(self, request):

        coupon_code = request.data.get(
            "coupon_code", ""
        ).strip()

        # 1. Validate coupon code input

        if not coupon_code:
            return Response(
                {
                    "success": False,
                    "message": "Please enter a coupon code."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # 2. Find coupon

        try:
            coupon = Coupon.objects.get(
                coupon_code__iexact=coupon_code
            )

        except Coupon.DoesNotExist:
            return Response(
                {
                    "success": False,
                    "message": "Invalid coupon code."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # 3. Get user cart

        cart = Cart.objects.filter(
            user=request.user
        ).first()

        if not cart or not cart.items.exists():
            return Response(
                {
                    "success": False,
                    "message": "Your cart is empty."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # 4. Calculate eligible amount

        checkout_serializer = CheckoutSerializer(cart)

        subtotal = checkout_serializer.get_subtotal_amount(cart)

        product_discount = checkout_serializer.get_discount_amount(cart)

        eligible_amount = (
            subtotal - product_discount
        ).quantize(Decimal("0.01"))

        # 5. Validate and calculate coupon discount

        try:

            coupon_discount = validate_coupon(
                coupon,
                request.user,
                eligible_amount
            )

        except CouponError as error:

            return Response(
                {
                    "success": False,
                    "message": str(error)
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # 6. Save applied coupon
        # Do not increment used_count here.
        # Do not create CouponUsage here.

        AppliedCoupon.objects.update_or_create(
            user=request.user,
            defaults={
                "coupon": coupon
            }
        )

        # 7. Calculate final checkout amount

        shipping_fee = checkout_serializer.get_shipping_fee(cart)

        final_amount = (
            eligible_amount
            - coupon_discount
            + shipping_fee
        ).quantize(Decimal("0.01"))

        # 8. Success response

        return Response(
            {
                "success": True,
                "message": "Coupon applied successfully.",
                "data": {
                    "coupon_code": coupon.coupon_code,
                    "subtotal_amount": str(subtotal),
                    "product_discount_amount": str(product_discount),
                    "coupon_discount_amount": str(coupon_discount),
                    "shipping_fee": str(shipping_fee),
                    "total_amount": str(final_amount)
                }
            },
            status=status.HTTP_200_OK
        )


class RemoveCouponAPIView(APIView):
    permission_classes = [IsCustomUser]

    def delete(self, request):
        AppliedCoupon.objects.filter(
            user=request.user
        ).delete()

        return Response({
            "message": "Coupon removed successfully."
        }, status=status.HTTP_200_OK)



    
# PLACE COD ORDER API

class PlaceOrderAPIView(APIView):

    permission_classes = [IsCustomUser]


    def post(self, request):

        idempotency_key = request.headers.get("Idempotency-Key")

        if not idempotency_key:
            return Response(
                {
                    "success": False,
                    "message": "Idempotency-Key header is required."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check existing order before serializer/cart validation.
        existing_order = Order.objects.filter(
            user=request.user,
            idempotency_key=idempotency_key
        ).first()

        if existing_order:

            if existing_order.payment_method != 'COD':
                return Response(
                    {
                        "success": False,
                        "message": (
                            "This idempotency key was used "
                            "for another payment method."
                        )
                    },
                    status=status.HTTP_409_CONFLICT
                )

            return Response(
                {
                    "success": True,
                    "message": "Order already created.",
                    "data": {
                        "order_id": existing_order.id,
                        "order_number": existing_order.order_number,
                        "order_status": existing_order.order_status,
                        "payment_method": existing_order.payment_method,
                        "payment_status": existing_order.payment_status,
                        "coupon_code": (
                            existing_order.coupon.coupon_code
                            if existing_order.coupon else None
                        ),
                        "coupon_discount_amount": str(
                            existing_order.coupon_discount_amount
                        ),
                        "total_amount": str(
                            existing_order.total_amount
                        )
                    }
                },
                status=status.HTTP_200_OK
            )

        serializer = PlaceOrderSerializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        validated_data = serializer.validated_data

        address_id = validated_data.get('address_id')

        shipping_address_data = validated_data.get(
            'shipping_address'
        )

        payment_method = validated_data['payment_method']

        if payment_method != 'COD':
            raise serializers.ValidationError({
                'payment_method': (
                    'Please use the Razorpay payment endpoint.'
                )
            })

    # Continue with your existing atomic order creation code.


        # 2. Atomic Order Creation

        

        try:

            with transaction.atomic():

                # 3. Lock User Cart

                cart = Cart.objects.select_for_update().filter(
                    user=request.user
                ).first()

                if not cart:

                    raise serializers.ValidationError({
                        'cart': 'Your cart is empty.'
                    })


                # Check whether this checkout request already created an order
                existing_order = Order.objects.filter(
                    user=request.user,
                    idempotency_key=idempotency_key
                ).first()

                if existing_order:
                    if existing_order.payment_method != 'COD':
                        return Response(
                            {
                                "success": False,
                                "message": "This idempotency key was used for another payment method."
                            },
                            status=status.HTTP_409_CONFLICT
                        )

                    return Response(
                        {
                            "success": True,
                            "message": "Order already created.",
                            "data": {
                                "order_id": existing_order.id,
                                "order_number": existing_order.order_number,
                                "order_status": existing_order.order_status,
                                "payment_method": existing_order.payment_method,
                                "payment_status": existing_order.payment_status
                            }
                        },
                        status=status.HTTP_200_OK
                    )

                # 4. Lock Cart Items

                cart_items = list(
                    cart.items.select_for_update(
                        of=('self',)
                    ).select_related(
                        'product',
                        'product_size',
                        'product__category'
                    )
                )

                if not cart_items:

                    raise serializers.ValidationError({
                        'cart': 'Your cart is empty.'
                    })

               
                # 5. Lock Products and Product Sizes

                product_ids = {
                    item.product_id
                    for item in cart_items
                    if item.product_id is not None
                }

                size_ids = {
                    item.product_size_id
                    for item in cart_items
                    if item.product_size_id is not None
                }

                locked_products = Product.objects.select_for_update().filter(
                    id__in=product_ids
                ).order_by('id').in_bulk()

                locked_sizes = ProductSize.objects.select_for_update().filter(
                    id__in=size_ids
                ).order_by('id').in_bulk()

                # 6. Validate Cart Items

                stock_errors = []

                valid_items = []

                # ---------------------------------
                # First: Validate Each Cart Item
                # ---------------------------------

                for item in cart_items:

                    product = locked_products.get(item.product_id)

                    product_size = locked_sizes.get(
                        item.product_size_id
                    )

                    product_name = (
                        product.product_name
                        if product
                        else 'Unavailable product'
                    )

                    # Product or size deleted
                    if not product or not product_size:

                        stock_errors.append({
                            'product_id': item.product_id,
                            'product_size_id': item.product_size_id,
                            'product_name': product_name,
                            'message': (
                                'This product or selected size is no longer available. '
                                'Please remove it from your cart.'
                            )
                        })

                        continue

                    # Size must belong to selected product
                    if product_size.product_id != product.id:

                        stock_errors.append({
                            'product_id': product.id,
                            'product_size_id': product_size.id,
                            'product_name': product_name,
                            'message': 'Invalid size selected for this product.'
                        })

                        continue

                    # Product inactive
                    if not product.is_active:

                        stock_errors.append({
                            'product_id': product.id,
                            'product_size_id': product_size.id,
                            'product_name': product_name,
                            'message': f'{product_name} is currently unavailable.'
                        })

                        continue

                    # Category inactive
                    if (
                        not product.category
                        or product.category.status != 'Active'
                    ):

                        stock_errors.append({
                            'product_id': product.id,
                            'product_size_id': product_size.id,
                            'product_name': product_name,
                            'message': (
                                f'{product_name} category is currently unavailable.'
                            )
                        })

                        continue

                    # Product size inactive
                    if not product_size.is_active:

                        stock_errors.append({
                            'product_id': product.id,
                            'product_size_id': product_size.id,
                            'product_name': product_name,
                            'message': (
                                'The selected size is currently unavailable.'
                            )
                        })

                        continue

                    # Quantity validation
                    if item.quantity <= 0:

                        stock_errors.append({
                            'product_id': product.id,
                            'product_size_id': product_size.id,
                            'product_name': product_name,
                            'message': 'Invalid product quantity.'
                        })

                        continue

                    # Add only valid items
                    valid_items.append(item)

                # ---------------------------------
                # Second: Stop if Basic Errors Exist
                # ---------------------------------

                if stock_errors:

                    raise serializers.ValidationError({
                        'stock_errors': stock_errors
                    })

                # ---------------------------------
                # Third: Calculate Combined Quantities
                # ---------------------------------

                size_stock_deductions = defaultdict(int)

                product_stock_deductions = defaultdict(int)

                for item in valid_items:

                    size_stock_deductions[item.product_size_id] += (
                        item.quantity
                    )

                    product_stock_deductions[item.product_id] += (
                        item.quantity
                    )

                # ---------------------------------
                # Fourth: Validate Combined Variant Stock
                # ---------------------------------

                products_with_variant_errors = set()

                for size_id, total_quantity in size_stock_deductions.items():

                    product_size = locked_sizes.get(size_id)

                    if not product_size:
                        continue

                    product = locked_products.get(
                        product_size.product_id
                    )

                    if not product:
                        continue

                    if total_quantity > product_size.stock_quantity:

                        products_with_variant_errors.add(product.id)

                        stock_errors.append({
                            'product_id': product.id,
                            'product_size_id': product_size.id,
                            'product_name': product.product_name,
                            'message': (
                                f'Insufficient stock for {product_size.size} size. '
                                f'Available stock: {product_size.stock_quantity}.'
                            )
                        })

                # ---------------------------------
                # Fifth: Validate Maximum Purchase Quantity
                # ---------------------------------

                for product_id, total_quantity in product_stock_deductions.items():

                    product = locked_products.get(product_id)

                    if not product:
                        continue

                    max_quantity = product.max_purchase_quantity

                    if (
                        max_quantity is not None
                        and total_quantity > max_quantity
                    ):

                        stock_errors.append({
                            'product_id': product.id,
                            'product_size_id': None,
                            'product_name': product.product_name,
                            'message': (
                                f'Maximum purchase quantity for '
                                f'{product.product_name} is {max_quantity}.'
                            )
                        })

                # ---------------------------------
                # Sixth: Validate Total Product Stock
                # ---------------------------------

                for product_id, total_quantity in product_stock_deductions.items():

                    product = locked_products.get(product_id)

                    if not product:
                        continue

                    if product_id in products_with_variant_errors:
                        continue

                    if total_quantity > product.product_total_quantity:

                        stock_errors.append({
                            'product_id': product.id,
                            'product_size_id': None,
                            'product_name': product.product_name,
                            'message': (
                                f'Insufficient stock for {product.product_name}. '
                                f'Available stock: {product.product_total_quantity}.'
                            )
                        })

                # ---------------------------------
                # Seventh: Return All Stock Errors
                # ---------------------------------

                if stock_errors:

                    raise serializers.ValidationError({
                        'stock_errors': stock_errors
                    })

                # ---------------------------------
                # 7. Prepare Order Address Snapshot
                # ---------------------------------

                if shipping_address_data:

                    # New address OR edited saved address.
                    # Do NOT update Address Book.

                    address_data = {

                        'full_name': shipping_address_data['full_name'],

                        'address_nickname': (
                            shipping_address_data.get('address_nickname')
                        ),

                        'phone': shipping_address_data['phone_number'],

                        'street_address': (
                            shipping_address_data['street_address']
                        ),

                        'city': shipping_address_data['city'],

                        'postal_code': (
                            shipping_address_data['postal_code']
                        ),

                        'country': shipping_address_data.get(
                            'country',
                            'India'
                        )
                    }

                else:

                    # User selected a saved Address Book address.
                    # Lock and copy the saved address.

                    address = Address.objects.select_for_update().filter(
                        id=address_id,
                        user=request.user
                    ).first()

                    if not address:

                        raise serializers.ValidationError({
                            'address_id': 'Invalid delivery address.'
                        })

                    address_data = {

                        'full_name': address.full_name,

                        'address_nickname': address.address_nickname,

                        'phone': address.phone_number,

                        'street_address': address.street_address,

                        'city': address.city,

                        'postal_code': address.postal_code,

                        'country': address.country
                    }

                # ---------------------------------
                # 8. Calculate Order Amounts
                # ---------------------------------

                subtotal_amount = Decimal('0.00')

                discount_amount = Decimal('0.00')

                order_items_data = []

                # Use only validated items
                for item in valid_items:

                    product = locked_products[item.product_id]

                    product_size = locked_sizes[
                        item.product_size_id
                    ]

                    original_price = product_size.price

                    unit_price = original_price

                    # ---------------------------------
                    # Apply Product Offer
                    # ---------------------------------

                    # Apply Highest Product / Category Offer

                    percentage = product.discount_percentage

                    discount = (
                        original_price * percentage
                    ) / Decimal('100')

                    unit_price = (
                        original_price - discount
                    ).quantize(Decimal('0.01'))

                    # ---------------------------------
                    # Calculate Item Amounts
                    # ---------------------------------

                    item_subtotal = (
                        original_price * item.quantity
                    ).quantize(Decimal('0.01'))

                    item_discount = (
                        (original_price - unit_price) * item.quantity
                    ).quantize(Decimal('0.01'))

                    item_total = (
                        unit_price * item.quantity
                    ).quantize(Decimal('0.01'))

                    subtotal_amount += item_subtotal

                    discount_amount += item_discount

                    # ---------------------------------
                    # Prepare Order Item Snapshot
                    # ---------------------------------

                    order_items_data.append({

                        'product': product,

                        'product_size': product_size,

                        'product_name': product.product_name,

                        'product_size_value': product_size.size,

                        'quantity': item.quantity,

                        'original_unit_price': (
                            original_price.quantize(Decimal('0.01'))
                        ),

                        'unit_price': unit_price,

                        'subtotal': item_total

                    })

                # ---------------------------------
                # 9. Calculate Final Amount
                # ---------------------------------

                subtotal_amount = subtotal_amount.quantize(
                    Decimal('0.01')
                )

                discount_amount = discount_amount.quantize(
                    Decimal('0.01')
                )

                shipping_fee = Decimal('0.00')

                wallet_deduction = Decimal('0.00')

                total_amount = (
                    subtotal_amount
                    - discount_amount
                    + shipping_fee
                    - wallet_deduction
                ).quantize(Decimal('0.01'))

                if total_amount <= 0:

                    raise serializers.ValidationError({
                        'total_amount': 'Invalid order amount.'
                    })

                # ---------------------------------
                # 10. Create Order
                # ---------------------------------

                order = Order.objects.create(

                    user=request.user,

                    idempotency_key=idempotency_key,

                    subtotal_amount=subtotal_amount,

                    shipping_fee=shipping_fee,

                    discount_amount=discount_amount,

                    wallet_deduction=wallet_deduction,

                    total_amount=total_amount,

                    payment_method=payment_method,

                    payment_status='Pending',

                    order_status='Pending'

                )

            
    

                # ---------------------------------
                # 13. Create Order Address Snapshot
                # ---------------------------------

                OrderAddress.objects.create(

                    order=order,

                    full_name=address_data['full_name'],

                    address_nickname=address_data['address_nickname'],

                    phone=address_data['phone'],

                    street_address=address_data['street_address'],

                    city=address_data['city'],

                    postal_code=address_data['postal_code'],

                    country=address_data['country']

                )


                # Consume coupon only after creating the local order.
                coupon_discount = apply_coupon_to_order(
                    user=request.user,
                    order=order,
                    subtotal_amount=subtotal_amount,
                    discount_amount=discount_amount,
                    shipping_fee=shipping_fee,
                    wallet_deduction=wallet_deduction
                )


                # Allocate the coupon discount across order items.
                coupon_allocations = allocate_coupon_discount(
                    order_items_data,
                    coupon_discount
                )



                        
                
            

                # ---------------------------------
                # 14. Create Order Items + Initial Product History
                # ---------------------------------

                for index, item_data in enumerate(order_items_data):

                    order_item = OrderItem.objects.create(

                        order=order,

                        product=item_data['product'],

                        product_size=item_data['product_size'],

                        product_name=item_data['product_name'],

                        product_size_value=item_data['product_size_value'],

                        quantity=item_data['quantity'],

                        original_unit_price=item_data['original_unit_price'],

                        unit_price=item_data['unit_price'],

                        subtotal=item_data['subtotal'],

                        coupon_discount_amount=coupon_allocations[index],

                        status='Pending',

                        payment_status='Pending'
                    )

                    OrderStatusHistory.objects.create(

                        order_item=order_item,

                        status='Pending',

                        notes='Order placed successfully.'
                    )



                # ---------------------------------
                # 15. Reduce Product Size Stock
                # ---------------------------------

                for size_id, quantity in size_stock_deductions.items():

                    product_size = locked_sizes[size_id]

                    product_size.stock_quantity -= quantity

                    product_size.save(
                        update_fields=['stock_quantity']
                    )


                # Update Primary Variant
                # ---------------------------------

                for product_id in product_stock_deductions:

                    product = locked_products[product_id]

                    update_primary_variant_after_stock_change(
                        product
                    )

                # ---------------------------------
                # 16. Reduce Total Product Stock
                # ---------------------------------

                for product_id, quantity in product_stock_deductions.items():

                    product = locked_products[product_id]

                    product.product_total_quantity -= quantity

                    # Update Product Stock Status
                    if product.product_total_quantity <= 0:

                        product.status = 'Out of Stock'

                    else:

                        product.status = 'In Stock'

                    product.save(
                        update_fields=[
                            'product_total_quantity',
                            'status'
                        ]
                    )

                # ---------------------------------
                # 17. Clear Cart
                # ---------------------------------

                cart.items.all().delete()

                # ---------------------------------
                # 18. Success Response
                # ---------------------------------

                return Response(
                    {
                        'success': True,

                        'message': (
                            'Your order has been placed successfully.'
                        ),

                        'data': {

                            'order_id': order.id,

                            'order_number': order.order_number,

                            'order_status': order.order_status,

                            'payment_method': order.payment_method,

                            'payment_status': order.payment_status,

                            'subtotal_amount': str(
                                order.subtotal_amount
                            ),

                            'discount_amount': str(
                                order.discount_amount
                            ),

                            'shipping_fee': str(
                                order.shipping_fee
                            ),
                            'coupon_code': (
                                order.coupon.coupon_code
                                if order.coupon else None
                            ),

                            'coupon_discount_amount': str(
                                order.coupon_discount_amount
                            ),

                            'total_amount': str(
                                order.total_amount
                            ),

                            'created_at': order.created_at

                        }
                    },
                    status=status.HTTP_201_CREATED
                )

        except serializers.ValidationError:
            raise

        except Exception:

            return Response(
                {
                    'success': False,
                    'message': (
                        'Unable to place your order. Please try again.'
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )





# CREATE RAZORPAY ORDER API

class CreateRazorpayOrderAPIView(APIView):

    permission_classes = [IsCustomUser]


    def post(self, request):

        idempotency_key = request.headers.get("Idempotency-Key")

        if not idempotency_key:
            return Response(
                {
                    "success": False,
                    "message": "Idempotency-Key header is required."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check existing order before cart validation.
        existing_order = Order.objects.filter(
            user=request.user,
            idempotency_key=idempotency_key
        ).first()

        if existing_order:

            if existing_order.payment_method != 'RAZORPAY':
                return Response(
                    {
                        "success": False,
                        "message": (
                            "This idempotency key was used "
                            "for another payment method."
                        )
                    },
                    status=status.HTTP_409_CONFLICT
                )

            if (
                existing_order.payment_status in ['Pending', 'Failed']
                and existing_order.order_status == 'Pending'
                and existing_order.reservation_status
                    == Order.ReservationStatus.RESERVED
                and existing_order.razorpay_order_id
            ):
                return Response(
                    {
                        "success": True,
                        "message": "Razorpay order already created.",
                        "data": get_razorpay_payment_data(existing_order)
                    },
                    status=status.HTTP_200_OK
                )

            return Response(
                {
                    "success": False,
                    "message": (
                        "This checkout request already has an order. "
                        "Please retry using the existing order."
                    )
                },
                status=status.HTTP_409_CONFLICT
            )

        serializer = PlaceOrderSerializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        validated_data = serializer.validated_data

        if validated_data['payment_method'] != 'RAZORPAY':
            return Response(
                {
                    'success': False,
                    'message': 'Invalid payment method.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        address_id = validated_data.get('address_id')

        shipping_address_data = validated_data.get(
            'shipping_address'
        )

        # Continue with your existing atomic order creation code.

            

        try:

            with transaction.atomic():

                # ---------------------------------
                # 2. Check Existing Razorpay Order FIRST
                # ---------------------------------

                existing_order = Order.objects.filter(
                    user=request.user,
                    idempotency_key=idempotency_key
                ).first()

                if existing_order:

                    if existing_order.payment_method != 'RAZORPAY':

                        return Response(
                            {
                                "success": False,
                                "message": "This idempotency key was used for another payment method."
                            },
                            status=status.HTTP_409_CONFLICT
                        )

                    if (
                        existing_order.payment_status in ['Pending', 'Failed']
                        and existing_order.order_status == 'Pending'
                        and existing_order.reservation_status == Order.ReservationStatus.RESERVED
                        and existing_order.razorpay_order_id
                    ):

                        return Response(
                            {
                                "success": True,
                                "message": "Razorpay order already created.",
                                "data": get_razorpay_payment_data(existing_order)
                            },
                            status=status.HTTP_200_OK
                        )

                    return Response(
                        {
                            "success": False,
                            "message": "This checkout request already has an order, but its payment session is no longer valid. Please retry using the existing order."
                        },
                        status=status.HTTP_409_CONFLICT
                    )

                # ---------------------------------
                # 3. Lock User Cart
                # ---------------------------------

                cart = Cart.objects.select_for_update().filter(
                    user=request.user
                ).first()

                if not cart:

                    raise serializers.ValidationError({
                        'cart': 'Your cart is empty.'
                    })

                # ---------------------------------
                # 4. Lock Cart Items
                # ---------------------------------

                cart_items = list(
                    cart.items.select_for_update(
                        of=('self',)
                    ).select_related(
                        'product',
                        'product_size',
                        'product__category'
                    )
                )

                if not cart_items:

                    raise serializers.ValidationError({
                        'cart': 'Your cart is empty.'
                    })


             

                # ---------------------------------
                # 5. Lock Products and Product Sizes
                # ---------------------------------

                product_ids = {
                    item.product_id
                    for item in cart_items
                    if item.product_id is not None
                }

                size_ids = {
                    item.product_size_id
                    for item in cart_items
                    if item.product_size_id is not None
                }

                locked_products = Product.objects.select_for_update().filter(
                    id__in=product_ids
                ).order_by('id').in_bulk()

                locked_sizes = ProductSize.objects.select_for_update().filter(
                    id__in=size_ids
                ).order_by('id').in_bulk()

                # ---------------------------------
                # 6. Validate Cart Items
                # ---------------------------------

                stock_errors = []

                valid_items = []

                for item in cart_items:

                    product = locked_products.get(item.product_id)

                    product_size = locked_sizes.get(
                        item.product_size_id
                    )

                    product_name = (
                        product.product_name
                        if product
                        else 'Unavailable product'
                    )

                    if not product or not product_size:

                        stock_errors.append({
                            'product_name': product_name,
                            'message': (
                                'Product or selected size is unavailable.'
                            )
                        })

                        continue

                    if product_size.product_id != product.id:

                        stock_errors.append({
                            'product_name': product_name,
                            'message': 'Invalid product size.'
                        })

                        continue

                    if not product.is_active:

                        stock_errors.append({
                            'product_name': product_name,
                            'message': 'Product is unavailable.'
                        })

                        continue

                    if (
                        not product.category
                        or product.category.status != 'Active'
                    ):

                        stock_errors.append({
                            'product_name': product_name,
                            'message': 'Product category is unavailable.'
                        })

                        continue

                    if not product_size.is_active:

                        stock_errors.append({
                            'product_name': product_name,
                            'message': 'Selected size is unavailable.'
                        })

                        continue

                    if item.quantity <= 0:

                        stock_errors.append({
                            'product_name': product_name,
                            'message': 'Invalid product quantity.'
                        })

                        continue

                    valid_items.append(item)

                if stock_errors:

                    raise serializers.ValidationError({
                        'stock_errors': stock_errors
                    })

                # ---------------------------------
                # 7. Calculate Combined Quantities
                # ---------------------------------

                size_stock_deductions = defaultdict(int)

                product_stock_deductions = defaultdict(int)

                for item in valid_items:

                    size_stock_deductions[
                        item.product_size_id
                    ] += item.quantity

                    product_stock_deductions[
                        item.product_id
                    ] += item.quantity

                # ---------------------------------
                # 8. Validate Variant Stock
                # ---------------------------------

                for size_id, quantity in size_stock_deductions.items():

                    product_size = locked_sizes[size_id]

                    if quantity > product_size.stock_quantity:

                        stock_errors.append({
                            'product_name': (
                                locked_products[
                                    product_size.product_id
                                ].product_name
                            ),
                            'message': (
                                f'Insufficient stock for '
                                f'{product_size.size} size. '
                                f'Available: {product_size.stock_quantity}.'
                            )
                        })

                # ---------------------------------
                # 9. Validate Product Stock
                # ---------------------------------

                for product_id, quantity in product_stock_deductions.items():

                    product = locked_products[product_id]

                    if quantity > product.product_total_quantity:

                        stock_errors.append({
                            'product_name': product.product_name,
                            'message': (
                                f'Insufficient stock. '
                                f'Available: {product.product_total_quantity}.'
                            )
                        })

                    max_quantity = product.max_purchase_quantity

                    if (
                        max_quantity is not None
                        and quantity > max_quantity
                    ):

                        stock_errors.append({
                            'product_name': product.product_name,
                            'message': (
                                f'Maximum purchase quantity is '
                                f'{max_quantity}.'
                            )
                        })

                if stock_errors:

                    raise serializers.ValidationError({
                        'stock_errors': stock_errors
                    })

                # ---------------------------------
                # 10. Prepare Address Snapshot
                # ---------------------------------

                if shipping_address_data:

                    address_data = {

                        'full_name': shipping_address_data['full_name'],

                        'address_nickname': (
                            shipping_address_data.get(
                                'address_nickname'
                            )
                        ),

                        'phone': shipping_address_data['phone_number'],

                        'street_address': (
                            shipping_address_data['street_address']
                        ),

                        'city': shipping_address_data['city'],

                        'postal_code': (
                            shipping_address_data['postal_code']
                        ),

                        'country': shipping_address_data.get(
                            'country',
                            'India'
                        )
                    }

                else:

                    address = Address.objects.select_for_update().filter(
                        id=address_id,
                        user=request.user
                    ).first()

                    if not address:

                        raise serializers.ValidationError({
                            'address_id': 'Invalid delivery address.'
                        })

                    address_data = {

                        'full_name': address.full_name,

                        'address_nickname': address.address_nickname,

                        'phone': address.phone_number,

                        'street_address': address.street_address,

                        'city': address.city,

                        'postal_code': address.postal_code,

                        'country': address.country
                    }

                # ---------------------------------
                # 11. Calculate Order Amounts
                # ---------------------------------

                subtotal_amount = Decimal('0.00')

                discount_amount = Decimal('0.00')

                order_items_data = []

                for item in valid_items:

                    product = locked_products[item.product_id]

                    product_size = locked_sizes[
                        item.product_size_id
                    ]

                    original_price = product_size.price

                    unit_price = original_price

                    percentage = product.discount_percentage

                    discount = (
                        original_price * percentage
                    ) / Decimal('100')

                    unit_price = (
                        original_price - discount
                    ).quantize(Decimal('0.01'))

                    item_subtotal = (
                        original_price * item.quantity
                    ).quantize(Decimal('0.01'))

                    item_discount = (
                        (original_price - unit_price) * item.quantity
                    ).quantize(Decimal('0.01'))

                    item_total = (
                        unit_price * item.quantity
                    ).quantize(Decimal('0.01'))

                    subtotal_amount += item_subtotal

                    discount_amount += item_discount

                    order_items_data.append({

                        'product': product,

                        'product_size': product_size,

                        'product_name': product.product_name,

                        'product_size_value': product_size.size,

                        'quantity': item.quantity,

                        'original_unit_price': (
                            original_price.quantize(
                                Decimal('0.01')
                            )
                        ),

                        'unit_price': unit_price,

                        'subtotal': item_total

                    })

                subtotal_amount = subtotal_amount.quantize(
                    Decimal('0.01')
                )

                discount_amount = discount_amount.quantize(
                    Decimal('0.01')
                )

                shipping_fee = Decimal('0.00')

                wallet_deduction = Decimal('0.00')

                total_amount = (
                    subtotal_amount
                    - discount_amount
                    + shipping_fee
                    - wallet_deduction
                ).quantize(Decimal('0.01'))

                if total_amount <= 0:

                    raise serializers.ValidationError({
                        'total_amount': 'Invalid order amount.'
                    })

                # ---------------------------------
                # 12. Create Local Order
                # ---------------------------------


                order = Order.objects.create(

                    user=request.user,

                    idempotency_key=idempotency_key,

                    subtotal_amount=subtotal_amount,

                    shipping_fee=shipping_fee,

                    discount_amount=discount_amount,

                    wallet_deduction=wallet_deduction,

                    total_amount=total_amount,

                    payment_method='RAZORPAY',

                    payment_status='Pending',

                    order_status='Pending',

                 
                    reservation_status=(
                        Order.ReservationStatus.RESERVED
                    )

                )


                coupon_discount = apply_coupon_to_order(
                    user=request.user,
                    order=order,
                    subtotal_amount=subtotal_amount,
                    discount_amount=discount_amount,
                    shipping_fee=shipping_fee,
                    wallet_deduction=wallet_deduction
                )


                # Allocate the coupon discount across order items.
                coupon_allocations = allocate_coupon_discount(
                    order_items_data,
                    coupon_discount
                )



                # ---------------------------------
                # 13. Create Order Address
                # ---------------------------------

                OrderAddress.objects.create(

                    order=order,

                    full_name=address_data['full_name'],

                    address_nickname=address_data['address_nickname'],

                    phone=address_data['phone'],

                    street_address=address_data['street_address'],

                    city=address_data['city'],

                    postal_code=address_data['postal_code'],

                    country=address_data['country']

                )

                # ---------------------------------
                # 14. Create Order Items
                # ---------------------------------


                for index, item_data in enumerate(order_items_data):

                    order_item = OrderItem.objects.create(

                        order=order,

                        product=item_data['product'],

                        product_size=item_data['product_size'],

                        product_name=item_data['product_name'],

                        product_size_value=item_data['product_size_value'],

                        quantity=item_data['quantity'],

                        original_unit_price=item_data['original_unit_price'],

                        unit_price=item_data['unit_price'],

                        subtotal=item_data['subtotal'],

                        coupon_discount_amount=coupon_allocations[index],

                        status='Pending',

                        payment_status='Pending'
                    )

                    OrderStatusHistory.objects.create(

                        order_item=order_item,

                        status='Pending',

                        notes='Waiting for Razorpay payment.'

                    )


                # ---------------------------------
                # 15. Reserve Product Size Stock
                # ---------------------------------

                for size_id, quantity in size_stock_deductions.items():

                    product_size = locked_sizes[size_id]

                    product_size.stock_quantity -= quantity

                    product_size.save(
                        update_fields=['stock_quantity']
                    )


                # ---------------------------------
                # Update Primary Variant
                # ---------------------------------

                for product_id in product_stock_deductions:

                    product = locked_products[product_id]

                    update_primary_variant_after_stock_change(
                        product
                    )

                # ---------------------------------
                # 16. Reserve Total Product Stock
                # ---------------------------------

                for product_id, quantity in product_stock_deductions.items():

                    product = locked_products[product_id]

                    product.product_total_quantity -= quantity

                    if product.product_total_quantity <= 0:

                        product.status = 'Out of Stock'

                    else:

                        product.status = 'In Stock'

                    product.save(
                        update_fields=[
                            'product_total_quantity',
                            'status'
                        ]
                    )

                # ---------------------------------
                # 17. Create Actual Razorpay Order
                # ---------------------------------

                razorpay_order = razorpay_client.order.create({

                    'amount': int(order.total_amount * 100),

                    'currency': 'INR',

                    'receipt': order.order_number,

                    'notes': {

                        'order_number': order.order_number,

                        'user_id': str(request.user.id)

                    }

                })

                # ---------------------------------
                # 18. Save Razorpay Order ID
                # ---------------------------------

                order.razorpay_order_id = razorpay_order['id']
                order.payment_expires_at = (
                    timezone.now()
                    + timedelta(
                        minutes=getattr(
                            settings,
                            'PAYMENT_EXPIRY_MINUTES',
                            5
                        )
                    )
                )

                order.save(
                    update_fields=[
                        'razorpay_order_id',
                        'payment_expires_at',
                        'updated_at'
                    ]
                )

                # ---------------------------------
                # 19. Clear Cart Immediately
                # ---------------------------------

                cart.items.all().delete()

                # ---------------------------------
                # 19. Return Razorpay Details
                # ---------------------------------

                return Response(
                    {
                        'success': True,

                        'message': (
                            'Razorpay order created successfully.'
                        ),

                        'data': {

                            'order_id': order.id,

                            'order_number': order.order_number,
                              'coupon_code': (
                                order.coupon.coupon_code
                                if order.coupon else None
                            ),

                            'coupon_discount_amount': str(
                                order.coupon_discount_amount
                            ),

                            'razorpay_order_id': (
                                order.razorpay_order_id
                            ),

                            'razorpay_key_id': (
                                settings.RAZORPAY_KEY_ID
                            ),
                          

                            'amount': razorpay_order['amount'],

                            'currency': razorpay_order['currency'],

                            'payment_status': order.payment_status,

                            'reservation_status': (
                                order.reservation_status
                            ),



                        }
                    },
                    status=status.HTTP_201_CREATED
                )

        except serializers.ValidationError:
            raise

        except Exception:

            return Response(
                {
                    'success': False,
                    'message': (
                        'Unable to create Razorpay order. '
                        'Please try again.'
                    )
                },
                status=status.HTTP_502_BAD_GATEWAY
            )




class VerifyRazorpayPaymentAPIView(APIView):

    permission_classes = [IsCustomUser]

    def post(self, request):

        serializer = RazorpayPaymentVerificationSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        order_id = data['order_id']
        razorpay_order_id = data['razorpay_order_id']
        razorpay_payment_id = data['razorpay_payment_id']
        razorpay_signature = data['razorpay_signature']

        try:

            with transaction.atomic():

                # 1. Lock Order

                locked_order = Order.objects.select_for_update().filter(
                    id=order_id,
                    user=request.user,
                    payment_method='RAZORPAY'
                ).first()

                if not locked_order:
                    return Response({
                        'success': False,
                        'message': 'Order not found.'
                    }, status=status.HTTP_404_NOT_FOUND)

                # 2. Check Razorpay Order ID

                if locked_order.razorpay_order_id != razorpay_order_id:
                    return Response({
                        'success': False,
                        'message': 'Invalid Razorpay order ID.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # 3. Idempotency Check

                if locked_order.payment_status == 'Paid':

                    if locked_order.razorpay_payment_id == razorpay_payment_id:
                        return Response({
                            'success': True,
                            'message': 'Payment already verified.',
                            'data': {
                                'order_id': locked_order.id,
                                'order_number': locked_order.order_number,
                                'payment_status': locked_order.payment_status,
                                'order_status': locked_order.order_status,
                                'reservation_status': locked_order.reservation_status
                            }
                        }, status=status.HTTP_200_OK)

                    return Response({
                        'success': False,
                        'message': 'This order has already been paid.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # 4. Validate Reservation

                if (
                    locked_order.reservation_status
                    != Order.ReservationStatus.RESERVED
                ):
                    return Response({
                        'success': False,
                        'message': 'Stock reservation is unavailable.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                if locked_order.payment_status not in ['Pending', 'Failed']:
                    return Response({
                        'success': False,
                        'message': 'This order is not awaiting payment.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # 5. Calculate Current Remaining Amount

                remaining_items = get_remaining_payable_items(
                    locked_order
                )

                expected_amount = int(
                    get_remaining_payable_amount(locked_order)
                    * Decimal('100')
                )

                if not remaining_items.exists() or expected_amount <= 0:
                    return Response({
                        'success': False,
                        'message': 'No remaining payment is required.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # 6. Verify Signature

                try:

                    razorpay_client.utility.verify_payment_signature({

                        'razorpay_order_id': razorpay_order_id,

                        'razorpay_payment_id': razorpay_payment_id,

                        'razorpay_signature': razorpay_signature

                    })

                except Exception:

                    return Response({
                        'success': False,
                        'message': 'Payment signature verification failed.'
                    }, status=status.HTTP_400_BAD_REQUEST)


                
                # Fetch the exact Razorpay order session.

                try:

                    gateway_order = razorpay_client.order.fetch(
                        razorpay_order_id
                    )

                except Exception:

                    return Response({
                        'success': False,
                        'message': 'Unable to verify Razorpay order.'
                    }, status=status.HTTP_502_BAD_GATEWAY)


                expected_amount = int(
                    get_remaining_payable_amount(locked_order)
                    * Decimal('100')
                )

                session_amount = gateway_order.get('amount')

                if session_amount != expected_amount:
                    return Response({
                        'success': False,
                        'message': (
                            'Payment amount has changed. '
                            'Please create a new retry payment.'
                        )
                    }, status=status.HTTP_400_BAD_REQUEST)


                # 7. Fetch Payment from Razorpay

                try:

                    payment_details = razorpay_client.payment.fetch(
                        razorpay_payment_id
                    )

                except Exception:

                    return Response({
                        'success': False,
                        'message': 'Unable to verify payment with Razorpay.'
                    }, status=status.HTTP_502_BAD_GATEWAY)

                # 8. Validate Payment Details

                if payment_details.get('order_id') != razorpay_order_id:
                    return Response({
                        'success': False,
                        'message': 'Payment does not belong to this order.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                if payment_details.get('amount') != expected_amount:
                    return Response({
                        'success': False,
                        'message': 'Payment amount mismatch.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                if payment_details.get('currency') != 'INR':
                    return Response({
                        'success': False,
                        'message': 'Invalid payment currency.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # 9. Check Duplicate Payment ID

                existing_payment = Order.objects.filter(
                    razorpay_payment_id=razorpay_payment_id
                ).exclude(
                    id=locked_order.id
                ).first()

                if existing_payment:
                    return Response({
                        'success': False,
                        'message': 'This payment ID is already used.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # 10. Handle Failed Payment

                payment_gateway_status = payment_details.get('status')

                if payment_gateway_status == 'failed':

                    remaining_items.update(
                        payment_status='Failed'
                    )

                    update_order_payment_status(locked_order)

                    return Response({
                        'success': False,
                        'message': 'Payment failed. You can retry payment.',
                        'data': {
                            'order_id': locked_order.id,
                            'payment_status': locked_order.payment_status
                        }
                    }, status=status.HTTP_400_BAD_REQUEST)

                if payment_gateway_status != 'captured':
                    return Response({
                        'success': False,
                        'message': 'Payment has not been captured.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # 11. Update Only Remaining Unpaid Items

                remaining_items.update(
                    payment_status='Paid'
                )

                # 12. Save Payment Details

                locked_order.razorpay_payment_id = razorpay_payment_id

                locked_order.reservation_status = (
                    Order.ReservationStatus.COMMITTED
                )

                locked_order.save(update_fields=[
                    'razorpay_payment_id',
                    'reservation_status',
                    'updated_at'
                ])

                # 13. Recalculate Parent Order Payment Status

                update_order_payment_status(locked_order)

                # 14. Success Response

                return Response({

                    'success': True,

                    'message': 'Payment verified successfully.',

                    'data': {
                        'order_id': locked_order.id,
                        'order_number': locked_order.order_number,
                        'payment_status': locked_order.payment_status,
                        'reservation_status': locked_order.reservation_status,
                        'order_status': locked_order.order_status,
                        'razorpay_payment_id': locked_order.razorpay_payment_id
                    }

                }, status=status.HTTP_200_OK)

        except Exception:

            import logging

            logger = logging.getLogger(__name__)

            logger.exception(
                'Razorpay verification failed for order %s',
                order_id
            )

            return Response({
                'success': False,
                'message': 'Unable to complete payment verification.'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)



class RazorpayPaymentFailedAPIView(APIView):

    permission_classes = [IsCustomUser]

    def post(self, request):

        order_id = request.data.get("order_id")
        razorpay_order_id = request.data.get("razorpay_order_id")
        razorpay_payment_id = request.data.get("razorpay_payment_id")

        if not all([
            order_id,
            razorpay_order_id,
            razorpay_payment_id
        ]):
            return Response(
                {
                    "success": False,
                    "message": "Payment details are required."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            with transaction.atomic():

                order = (
                    Order.objects
                    .select_for_update()
                    .filter(
                        id=order_id,
                        user=request.user,
                        payment_method="RAZORPAY"
                    )
                    .first()
                )

                if not order:

                    return Response(
                        {
                            "success": False,
                            "message": "Order not found."
                        },
                        status=status.HTTP_404_NOT_FOUND
                    )

                # Validate Razorpay order ID

                if order.razorpay_order_id != razorpay_order_id:

                    return Response(
                        {
                            "success": False,
                            "message": "Invalid Razorpay order ID."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Already paid orders cannot be marked failed

                if order.payment_status == "Paid":

                    return Response(
                        {
                            "success": False,
                            "message": "This order is already paid."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Stock must still be reserved

                if (
                    order.reservation_status
                    != Order.ReservationStatus.RESERVED
                ):

                    return Response(
                        {
                            "success": False,
                            "message": "Stock reservation is no longer available."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Fetch actual payment details from Razorpay

                payment = razorpay_client.payment.fetch(
                    razorpay_payment_id
                )


                gateway_order = razorpay_client.order.fetch(
                    razorpay_order_id
                )

                expected_amount = int(
                    get_remaining_payable_amount(order)
                    * Decimal("100")
                )

                if gateway_order.get('amount') != expected_amount:
                    return Response(
                        {
                            "success": False,
                            "message": "Payment session amount mismatch."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )


                # Validate payment belongs to this order

                if payment.get("order_id") != razorpay_order_id:

                    return Response(
                        {
                            "success": False,
                            "message": "Payment does not belong to this order."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if payment.get("amount") != expected_amount:

                    return Response(
                        {
                            "success": False,
                            "message": "Payment amount mismatch."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if payment.get("currency") != "INR":

                    return Response(
                        {
                            "success": False,
                            "message": "Invalid payment currency."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Only mark genuinely failed payments

                if payment.get("status") != "failed":

                    return Response(
                        {
                            "success": False,
                            "message": "Payment is not in failed state."
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Update local order payment status

                order.payment_status = "Failed"

                order.save(
                    update_fields=[
                        "payment_status",
                        "updated_at"
                    ]
                )

                order.items.exclude(
                    status="Cancelled"
                ).update(
                    payment_status="Failed"
                )

                return Response(
                    {
                        "success": True,
                        "message": "Payment failure recorded successfully.",
                        "data": {
                            "order_id": order.id,
                            "payment_status": order.payment_status,
                            "order_status": order.order_status,
                            "reservation_status": order.reservation_status
                        }
                    },
                    status=status.HTTP_200_OK
                )

        except Exception:

            import logging

            logger = logging.getLogger(__name__)

            logger.exception(
                "Failed payment update error for order %s",
                order_id
            )

            return Response(
                {
                    "success": False,
                    "message": "Unable to verify failed payment."
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )






class RetryRazorpayPaymentAPIView(APIView):

    permission_classes = [IsCustomUser]

    def post(self, request):

        order_id = request.data.get('order_id')

        # 1. Validate Order ID

        if not order_id:
            return Response({
                'success': False,
                'message': 'Order ID is required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            order_id = int(order_id)
        except (ValueError, TypeError):
            return Response({
                'success': False,
                'message': 'Invalid order ID.'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:

            with transaction.atomic():

                # 2. Lock Order

                order = Order.objects.select_for_update().filter(
                    id=order_id,
                    user=request.user,
                    payment_method='RAZORPAY'
                ).first()

                if not order:
                    return Response({
                        'success': False,
                        'message': 'Order not found.'
                    }, status=status.HTTP_404_NOT_FOUND)

                # 3. Validate Order Payment Status

                if order.payment_status == 'Paid':
                    return Response({
                        'success': False,
                        'message': 'This order is already paid.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                remaining_items = get_remaining_payable_items(order)

                if not remaining_items.exists():
                    return Response({
                        'success': False,
                        'message': 'No unpaid products available for payment.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                remaining_amount = get_remaining_payable_amount(order)

                if remaining_amount <= 0:
                    return Response({
                        'success': False,
                        'message': 'No remaining amount is available for payment.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # 4. Validate Stock Reservation

                if (
                    order.reservation_status
                    != Order.ReservationStatus.RESERVED
                ):
                    return Response({
                        'success': False,
                        'message': 'Stock reservation is no longer available.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # 5. Calculate Remaining Payable Amount

                remaining_items = get_remaining_payable_items(order)

                remaining_amount = get_remaining_payable_amount(order)

                if not remaining_items.exists() or remaining_amount <= 0:
                    return Response({
                        'success': False,
                        'message': 'No remaining amount is available for payment.'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # 6. Create NEW Razorpay Order for Remaining Amount

                try:

                    razorpay_order = razorpay_client.order.create({

                        'amount': int(
                            remaining_amount * Decimal('100')
                        ),

                        'currency': 'INR',

                        'receipt': order.order_number,

                        'notes': {
                            'order_number': order.order_number,
                            'user_id': str(request.user.id),
                            'payment_type': 'remaining_order_payment'
                        }

                    })

                except Exception:

                    return Response({
                        'success': False,
                        'message': (
                            'Unable to create Razorpay payment. '
                            'Please try again.'
                        )
                    }, status=status.HTTP_502_BAD_GATEWAY)

                # 7. Save New Razorpay Order ID

                order.razorpay_order_id = razorpay_order['id']
                order.payment_expires_at = (
                    timezone.now()
                    + timedelta(
                        minutes=getattr(
                            settings,
                            'PAYMENT_EXPIRY_MINUTES',
                            5
                        )
                    )
                )


                order.save(update_fields=[
                    'razorpay_order_id',
                    'payment_expires_at',
                    'updated_at'
                ])

                # 8. Return Remaining Payment Details

                return Response({

                    'success': True,

                    'message': 'Retry payment is ready.',

                    'data': get_razorpay_payment_data(
                        order,
                        remaining_amount
                    )

                }, status=status.HTTP_200_OK)

        except Exception:

            import logging

            logger = logging.getLogger(__name__)

            logger.exception(
                'Razorpay retry failed for order %s',
                order_id
            )

            return Response({
                'success': False,
                'message': 'Unable to retry payment. Please try again.'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


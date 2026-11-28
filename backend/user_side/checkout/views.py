from decimal import Decimal
from collections import defaultdict
import logging

from django.db import transaction

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .models import Order, OrderAddress, OrderItem, Payment,OrderStatusHistory

from .serializers import (
    CheckoutSerializer,
    PlaceOrderSerializer
)

from user_side.cart.models import Cart
from user_side.Address_book.models import Address

from admin_side.products.models import Product, ProductSize


logger = logging.getLogger(__name__)


# =========================================
# CHECKOUT DETAILS API
# =========================================

class CheckoutDetailsAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        try:

            # ---------------------------------
            # 1. Get Logged-in User Cart
            # ---------------------------------

            cart = Cart.objects.filter(
                user=request.user
            ).first()

            if not cart:

                return Response(
                    {
                        'success': False,
                        'message': 'Your cart is empty.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # ---------------------------------
            # 2. Serialize Checkout Details
            # ---------------------------------

            serializer = CheckoutSerializer(
                cart,
                context={
                    'request': request
                }
            )

            return Response(
                {
                    'success': True,
                    'message': 'Checkout details fetched successfully.',
                    'data': serializer.data
                },
                status=status.HTTP_200_OK
            )

        except Exception:

            logger.exception(
                'Checkout details loading failed.'
            )

            return Response(
                {
                    'success': False,
                    'message': 'Unable to load checkout details.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# =========================================
# PLACE COD ORDER API
# =========================================

class PlaceOrderAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        # ---------------------------------
        # 1. Validate Request Data
        # ---------------------------------

        serializer = PlaceOrderSerializer(
            data=request.data,
            context={
                'request': request
            }
        )

        serializer.is_valid(
            raise_exception=True
        )

        validated_data = serializer.validated_data

        address_id = validated_data.get('address_id')

        shipping_address_data = validated_data.get(
            'shipping_address'
        )

        payment_method = validated_data['payment_method']

        # ---------------------------------
        # 2. Atomic Order Creation
        # ---------------------------------

        try:

            with transaction.atomic():

                # ---------------------------------
                # 3. Lock User Cart
                # ---------------------------------

                cart = Cart.objects.select_for_update().filter(
                    user=request.user
                ).first()

                if not cart:

                    return Response(
                        {
                            'success': False,
                            'message': 'Your cart is empty.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # ---------------------------------
                # 4. Lock Cart Items
                # ---------------------------------

                cart_items = list(
                    cart.items.select_for_update().select_related(
                        'product',
                        'product_size',
                        'product__category'
                    )
                )

                if not cart_items:

                    return Response(
                        {
                            'success': False,
                            'message': 'Your cart is empty.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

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
                ).in_bulk()

                locked_sizes = ProductSize.objects.select_for_update().filter(
                    id__in=size_ids
                ).in_bulk()

                # ---------------------------------
                # 6. Validate Stock Again
                # ---------------------------------

                # First: Calculate total quantity for each ProductSize

                size_stock_deductions = defaultdict(int)

                product_stock_deductions = defaultdict(int)

                for item in cart_items:

                    if item.product_size_id:
                        size_stock_deductions[item.product_size_id] += item.quantity

                    if item.product_id:
                        product_stock_deductions[item.product_id] += item.quantity


                # Second: Validate each cart item

                for item in cart_items:

                    product = locked_products.get(item.product_id)

                    product_size = locked_sizes.get(item.product_size_id)

                    # Product or size deleted
                    if not product or not product_size:

                        return Response(
                            {
                                'success': False,
                                'message': (
                                    'A product in your cart is unavailable. '
                                    'Please update your cart.'
                                )
                            },
                            status=status.HTTP_400_BAD_REQUEST
                        )

                    # Product inactive
                    if not product.is_active:

                        return Response(
                            {
                                'success': False,
                                'message': (
                                    f'{product.product_name} is unavailable.'
                                )
                            },
                            status=status.HTTP_400_BAD_REQUEST
                        )

                    # Category inactive
                    if (
                        not product.category
                        or product.category.status != 'Active'
                    ):

                        return Response(
                            {
                                'success': False,
                                'message': (
                                    f'{product.product_name} category '
                                    'is unavailable.'
                                )
                            },
                            status=status.HTTP_400_BAD_REQUEST
                        )

                    # Product size inactive
                    if not product_size.is_active:

                        return Response(
                            {
                                'success': False,
                                'message': (
                                    f'{product.product_name} selected '
                                    'size is unavailable.'
                                )
                            },
                            status=status.HTTP_400_BAD_REQUEST
                        )

                    # Quantity must be positive
                    if item.quantity <= 0:

                        return Response(
                            {
                                'success': False,
                                'message': 'Invalid product quantity.'
                            },
                            status=status.HTTP_400_BAD_REQUEST
                        )


                # Third: Validate combined quantity for each ProductSize

                for size_id, total_quantity in size_stock_deductions.items():

                    product_size = locked_sizes[size_id]

                    if total_quantity > product_size.stock_quantity:

                        return Response(
                            {
                                'success': False,
                                'message': (
                                    f'Insufficient stock available for '
                                    f'{product_size.size} size. '
                                    f'Available stock: {product_size.stock_quantity}.'
                                )
                            },
                            status=status.HTTP_400_BAD_REQUEST
                        )


                # Fourth: Validate maximum purchase quantity per product

                for product_id, total_quantity in product_stock_deductions.items():

                    product = locked_products[product_id]

                    if product.max_purchase_quantity is not None:

                        if total_quantity > product.max_purchase_quantity:

                            return Response(
                                {
                                    'success': False,
                                    'message': (
                                        f'Maximum purchase quantity for '
                                        f'{product.product_name} is '
                                        f'{product.max_purchase_quantity}.'
                                    )
                                },
                                status=status.HTTP_400_BAD_REQUEST
                            )


                # Fifth: Validate total product stock

                for product_id, total_quantity in product_stock_deductions.items():

                    product = locked_products[product_id]

                    if total_quantity > product.product_total_quantity:

                        return Response(
                            {
                                'success': False,
                                'message': (
                                    f'Insufficient stock available for '
                                    f'{product.product_name}. '
                                    f'Available stock: {product.product_total_quantity}.'
                                )
                            },
                            status=status.HTTP_400_BAD_REQUEST
                        )
                # ---------------------------------
                # 7. Prepare Order Address Snapshot
                # ---------------------------------

                if shipping_address_data:

                    # Case 1:
                    # New address OR edited saved address.
                    #
                    # Use the submitted checkout address.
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

                    # Case 2:
                    # User selected a saved Address Book address.
                    #
                    # Copy the saved address into OrderAddress.

                    address = Address.objects.filter(
                        id=address_id,
                        user=request.user
                    ).first()

                    if not address:

                        return Response(
                            {
                                'success': False,
                                'message': 'Invalid delivery address.'
                            },
                            status=status.HTTP_400_BAD_REQUEST
                        )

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


                for item in cart_items:

                    product = locked_products[item.product_id]

                    product_size = locked_sizes[
                        item.product_size_id
                    ]

                    original_price = product_size.price

                    unit_price = original_price

                    # ---------------------------------
                    # Apply Product Offer
                    # ---------------------------------

                    if product.is_product_offer_active:

                        percentage = product.product_offer_percentage

                        discount = (
                            original_price * percentage
                        ) / Decimal('100')

                        unit_price = (
                            original_price - discount
                        ).quantize(Decimal('0.01'))

                    else:

                        unit_price = original_price.quantize(
                            Decimal('0.01')
                        )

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

                    return Response(
                        {
                            'success': False,
                            'message': 'Invalid order amount.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # ---------------------------------
                # 10. Create Order
                # ---------------------------------

                order = Order.objects.create(

                    user=request.user,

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
                # 11. Create Initial Order Status History
                # ---------------------------------

                OrderStatusHistory.objects.create(

                    order=order,

                    status=order.order_status,

                    notes='Order placed successfully.'

                )

                # ---------------------------------
                # 11. Create Payment Record
                # ---------------------------------

                Payment.objects.create(

                    order=order,

                    payment_method=payment_method,

                    amount=total_amount,

                    payment_status='Pending'

                )

                # ---------------------------------
                # 12. Create Order Address Snapshot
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
                # 13. Create Order Items
                # ---------------------------------

                for item_data in order_items_data:

                    OrderItem.objects.create(

                        order=order,

                        product=item_data['product'],

                        product_size=item_data['product_size'],

                        product_name=item_data['product_name'],

                        product_size_value=(
                            item_data['product_size_value']
                        ),

                        quantity=item_data['quantity'],

                        unit_price=item_data['unit_price'],

                        subtotal=item_data['subtotal'],
                        status='Active'

                    )

                # ---------------------------------
                # 14. Reduce Product Size Stock
                # ---------------------------------

                for size_id, quantity in size_stock_deductions.items():

                    product_size = locked_sizes[size_id]

                    product_size.stock_quantity -= quantity

                    product_size.save(
                        update_fields=['stock_quantity']
                    )

                # ---------------------------------
                # 15. Reduce Total Product Stock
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
                # 16. Clear Cart
                # ---------------------------------

                cart.items.all().delete()

                # ---------------------------------
                # 17. Success Response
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

                            'total_amount': str(
                                order.total_amount
                            ),

                            'created_at': order.created_at

                        }
                    },
                    status=status.HTTP_201_CREATED
                )

        except Exception:

            logger.exception(
                'Order placement failed for user %s.',
                request.user.id
            )

            return Response(
                {
                    'success': False,
                    'message': 'Unable to place your order. Please try again.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
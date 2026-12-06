from decimal import Decimal
from collections import defaultdict
import logging

from django.db import transaction

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .models import (
    Order,
    OrderAddress,
    OrderItem,
    OrderStatusHistory
)
from .serializers import (
    CheckoutSerializer,
    PlaceOrderSerializer
)
from rest_framework import serializers
from collections import defaultdict
from user_side.cart.models import Cart
from user_side.Address_book.models import Address

from admin_side.products.models import Product, ProductSize
from user_side.authentication.permission import IsCustomUser

logger = logging.getLogger(__name__)


# CHECKOUT DETAILS API

class CheckoutDetailsAPIView(APIView):

    permission_classes = [IsCustomUser]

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

            return Response(
                {
                    'success': False,
                    'message': 'Unable to load checkout details.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# PLACE COD ORDER API

class PlaceOrderAPIView(APIView):

    permission_classes = [IsCustomUser]

    def post(self, request):

        # 1. Validate Request Data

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

        
                
                # ---------------------------------
                # 14. Create Order Items + Initial Product History
                # ---------------------------------

                for item_data in order_items_data:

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

                        status='Pending',

                        payment_status='Pending'
                    )

                    # Create initial history for this individual product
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

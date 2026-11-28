
from django.db import models
from django.conf import settings
from django.utils import timezone
import uuid


# ORDER NUMBER GENERATOR

def generate_order_number():
    date = timezone.now().strftime('%Y%m%d')
    unique_id = uuid.uuid4().hex[:12].upper()

    return f"FRG-{date}-{unique_id}"


# ORDER MODEL

class Order(models.Model):

    ORDER_STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Processing', 'Processing'),
        ('Shipped', 'Shipped'),
        ('Delivered', 'Delivered'),
        ('Cancelled', 'Cancelled'),
        ('Returned', 'Returned'),
    ]

    PAYMENT_METHOD_CHOICES = [
        ('COD', 'Cash on Delivery'),
    ]

    PAYMENT_STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Paid', 'Paid'),
        ('Failed', 'Failed'),
        ('Refunded', 'Refunded'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='orders'
    )

    order_number = models.CharField(max_length=50,unique=True,default=generate_order_number)
    subtotal_amount = models.DecimalField(max_digits=10,decimal_places=2)
    
    shipping_fee = models.DecimalField( max_digits=10,decimal_places=2, default=0 )

    discount_amount = models.DecimalField(max_digits=10,decimal_places=2, default=0)

    wallet_deduction = models.DecimalField(max_digits=10,decimal_places=2,default=0)

    total_amount = models.DecimalField(max_digits=10,decimal_places=2)

    payment_method = models.CharField(max_length=30,choices=PAYMENT_METHOD_CHOICES,default='COD')

    payment_status = models.CharField(max_length=30,choices=PAYMENT_STATUS_CHOICES,default='Pending')

    order_status = models.CharField(max_length=30, choices=ORDER_STATUS_CHOICES, default='Pending' )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'orders'
        ordering = ['-created_at']

    def __str__(self):
        return self.order_number


# ORDER ADDRESS MODEL

class OrderAddress(models.Model):

    order = models.OneToOneField(
        Order,
        on_delete=models.CASCADE,
        related_name='shipping_address'
    )

    full_name = models.CharField(max_length=150)

    address_nickname = models.CharField(max_length=100, null=True, blank=True )

    phone = models.CharField(max_length=20)

    street_address = models.CharField(max_length=255)

    city = models.CharField(max_length=100)

    postal_code = models.CharField(max_length=20)

    country = models.CharField(
        max_length=100,
        default='India'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'order_address'

    def __str__(self):
        return f"{self.full_name} - {self.order.order_number}"


# ORDER ITEM MODEL

class OrderItem(models.Model):

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='items'
    )

    product = models.ForeignKey(
        'products.Product',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='order_items'
    )

    product_size = models.ForeignKey(
        'products.ProductSize',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='order_items'
    )


    ITEM_STATUS_CHOICES = [
    ('Active', 'Active'),
    ('Cancelled', 'Cancelled'),
    ('Returned', 'Returned'),
]


    # Product details snapshot
    product_name = models.CharField(max_length=255)

    product_size_value = models.PositiveIntegerField( null=True, blank=True )

    quantity = models.PositiveIntegerField()

    unit_price = models.DecimalField(max_digits=10,decimal_places=2)

        
    status = models.CharField(max_length=20, choices=ITEM_STATUS_CHOICES, default='Active')

    subtotal = models.DecimalField(max_digits=10,decimal_places=2 )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'order_items'
        ordering = ['created_at']

    def __str__(self):
        return f"{self.product_name} - Qty: {self.quantity}"



class Payment(models.Model):

    PAYMENT_METHOD_CHOICES = [
        ('COD', 'Cash on Delivery'),
        ('ONLINE', 'Online Payment'),
    ]

    PAYMENT_STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Paid', 'Paid'),
        ('Failed', 'Failed'),
        ('Refunded', 'Refunded'),
    ]

    order = models.ForeignKey(
        Order,
        on_delete=models.PROTECT,
        related_name='payments'
    )

    payment_method = models.CharField(max_length=50, choices=PAYMENT_METHOD_CHOICES )

    transaction_id = models.CharField( max_length=255, null=True, blank=True)

    amount = models.DecimalField(max_digits=10, decimal_places=2 )

    payment_status = models.CharField( max_length=30, choices=PAYMENT_STATUS_CHOICES,  default='Pending')

    payment_date = models.DateTimeField( null=True,  blank=True )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'payments'

    def __str__(self):
        return f"{self.order.order_number} - {self.payment_method}"






class OrderStatusHistory(models.Model):

    order = models.ForeignKey(
         Order,
        on_delete=models.CASCADE,
        related_name='status_history'
    )

    status = models.CharField(  max_length=30, choices=Order.ORDER_STATUS_CHOICES)

    notes = models.TextField(  null=True,   blank=True )

    created_at = models.DateTimeField( auto_now_add=True)

    class Meta:
        db_table = 'order_status_history'
        ordering = ['created_at']

    def __str__(self):
        return f"{self.order.order_number} - {self.status}"




class ReturnRequest(models.Model):

    RETURN_STATUS_CHOICES = [
        ('Requested', 'Requested'),
        ('Approved', 'Approved'),
        ('Rejected', 'Rejected'),
        ('Completed', 'Completed'),
    ]

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='return_requests'
    )

    order_item = models.ForeignKey(
        OrderItem,
        on_delete=models.PROTECT,
        related_name='return_requests'
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='return_requests'
    )

    reason = models.TextField()

    return_status = models.CharField(max_length=30,  choices=RETURN_STATUS_CHOICES,    default='Requested')

    quantity = models.PositiveIntegerField()

    requested_at = models.DateTimeField(auto_now_add=True)

    approved_at = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'returns'
        ordering = ['-requested_at']

    def __str__(self):
        return f"{self.order.order_number} - {self.return_status}"





class OrderCancellation(models.Model):

    CANCELLED_BY_CHOICES = [
        ('Customer', 'Customer'),
        ('Admin', 'Admin'),
    ]

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='cancellations'
    )

    order_item = models.ForeignKey(
        OrderItem,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='cancellations'
    )

    cancelled_by = models.CharField(
        max_length=20,
        choices=CANCELLED_BY_CHOICES
    )

    reason = models.TextField()

    cancelled_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'order_cancellations'
        ordering = ['-cancelled_at']

    def __str__(self):
        return f"{self.order.order_number} - {self.cancelled_by}"
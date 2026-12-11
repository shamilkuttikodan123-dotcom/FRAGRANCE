
from user_side.checkout.models import OrderItem




# =========================================
# COMMON ORDER STATUS UPDATE
# =========================================

# =========================================
# COMMON ORDER STATUS UPDATE
# =========================================

def update_order_status(order):

    item_statuses = list(
        OrderItem.objects.filter(
            order=order
        ).values_list(
            'status',
            flat=True
        )
    )

    if not item_statuses:
        return order.order_status

    # Count each status
    total_items = len(item_statuses)

    cancelled_count = item_statuses.count('Cancelled')

    # All products cancelled
    if cancelled_count == total_items:
        new_status = 'Cancelled'

    else:
        # Ignore cancelled products for remaining calculations
        active_statuses = [
            status for status in item_statuses
            if status != 'Cancelled'
        ]

        total_active = len(active_statuses)

        returned_count = active_statuses.count('Returned')
        delivered_count = active_statuses.count('Delivered')
        shipped_count = active_statuses.count('Shipped')
        processing_count = active_statuses.count('Processing')
        pending_count = active_statuses.count('Pending')

        # All remaining products returned
        if returned_count == total_active:
            new_status = 'Returned'

        # All remaining products delivered
        elif delivered_count == total_active:
            new_status = 'Delivered'

        # All remaining products shipped
        elif shipped_count == total_active:
            new_status = 'Shipped'

        # All remaining products processing
        elif processing_count == total_active:
            new_status = 'Processing'

        # Some products returned
        elif returned_count > 0:
            new_status = 'Partially Returned'

        # Some products delivered
        elif delivered_count > 0:
            new_status = 'Partially Delivered'

        # Some products cancelled
        elif cancelled_count > 0:
            new_status = 'Partially Cancelled'

        # Some products processing or shipped
        elif processing_count > 0 or shipped_count > 0:
            new_status = 'Partially Fulfilled'

        else:
            new_status = 'Pending'

    # Save only if status changed
    if order.order_status != new_status:

        order.order_status = new_status

        order.save(
            update_fields=[
                'order_status',
                'updated_at',
            ]
        )

    return new_status
# =========================================
# COMMON ORDER PAYMENT STATUS UPDATE
# =========================================

def update_order_payment_status(order):
  
    # Update overall Order payment status using OrderItem payment statuses.

    # Rules:
    # - Cancelled items are ignored.
    # - All remaining items Refunded -> Refunded
    # - Some remaining items Refunded -> Partially Refunded
    # - All remaining items Paid -> Paid
    # - Any remaining item not Paid -> Pending
    # - All items Cancelled -> Pending
  

    active_items = order.items.exclude(
        status='Cancelled'
    )

    # All products cancelled
    if not active_items.exists():
        new_payment_status = 'Pending'

    # All remaining products refunded
    elif not active_items.exclude(
        payment_status='Refunded'
    ).exists():
        new_payment_status = 'Refunded'

    # Some remaining products refunded
    elif active_items.filter(
        payment_status='Refunded'
    ).exists():
        new_payment_status = 'Partially Refunded'

    # At least one remaining product is not Paid
    elif active_items.exclude(
        payment_status='Paid'
    ).exists():
        new_payment_status = 'Pending'

    # All remaining products are Paid
    else:
        new_payment_status = 'Paid'

    # Save only if payment status changed
    if order.payment_status != new_payment_status:
        order.payment_status = new_payment_status

        order.save(
            update_fields=[
                'payment_status',
                'updated_at',
            ]
        )

    return new_payment_status

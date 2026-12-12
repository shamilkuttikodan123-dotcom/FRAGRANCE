
from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from django.utils import timezone

from admin_side.coupons.models import Coupon, CouponUsage
from .models import AppliedCoupon


class CouponError(Exception):
    pass


def money(value):
    return Decimal(str(value)).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )



def validate_coupon(coupon, user, eligible_amount):
    eligible_amount = money(eligible_amount)

    if coupon.status != Coupon.Status.ACTIVE:
        raise CouponError("This coupon is inactive.")

    if coupon.expiry_date <= timezone.now():
        raise CouponError("This coupon has expired.")

    if coupon.usage_limit is not None:
        if coupon.used_count >= coupon.usage_limit:
            raise CouponError("Coupon usage limit reached.")

    if CouponUsage.objects.filter(
        coupon=coupon,
        user=user
    ).exists():
        raise CouponError("You have already used this coupon.")

    if eligible_amount <= 0:
        raise CouponError("Coupon is not applicable.")

    # Minimum order amount validation
    if eligible_amount < coupon.minimum_order_amount:
        raise CouponError(
            f"Minimum order amount of ₹{coupon.minimum_order_amount} "
            "is required to apply this coupon."
        )

    # Percentage discount calculation
    if coupon.discount_type == Coupon.DiscountType.PERCENTAGE:
        discount = (
            eligible_amount * coupon.discount_value
        ) / Decimal("100")

        # Maximum discount cap
        if coupon.max_discount is not None:
            discount = min(discount, coupon.max_discount)

    # Fixed discount calculation
    elif coupon.discount_type == Coupon.DiscountType.FIXED:
        discount = coupon.discount_value

    else:
        raise CouponError("Invalid coupon discount type.")

    discount = min(money(discount), eligible_amount)

    if discount <= 0:
        raise CouponError("Invalid coupon discount.")

    return money(discount)


def get_applied_coupon_discount(user, eligible_amount):
  
    # Checkout display calculation.
    # This function does not consume coupon usage.
    

    applied = AppliedCoupon.objects.select_related(
        "coupon"
    ).filter(user=user).first()

    if not applied:
        return None, Decimal("0.00")

    discount = validate_coupon(
        applied.coupon,
        user,
        eligible_amount
    )

    return applied.coupon, discount


def allocate_coupon_discount(order_items_data, coupon_discount):
  
    # Allocate the order coupon discount proportionally.
    # Uses integer paise to avoid rounding mismatches.
    

    coupon_discount = money(coupon_discount)

    item_subtotals = [
        money(item["subtotal"])
        for item in order_items_data
    ]

    total_subtotal = sum(
        item_subtotals,
        Decimal("0.00")
    )

    if not order_items_data:
        if coupon_discount != Decimal("0.00"):
            raise CouponError(
                "Cannot allocate coupon discount without order items."
            )
        return []

    if coupon_discount < 0 or coupon_discount > total_subtotal:
        raise CouponError("Invalid coupon discount.")

    if coupon_discount == Decimal("0.00"):
        return [
            Decimal("0.00")
            for _ in order_items_data
        ]

    if total_subtotal <= 0:
        raise CouponError("Invalid order item subtotal.")

    # Convert amounts into integer paise.
    total_paise = int(total_subtotal * 100)
    discount_paise = int(coupon_discount * 100)

    allocations_paise = []
    remainders = []

    allocated_paise = 0

    for index, subtotal in enumerate(item_subtotals):

        subtotal_paise = int(subtotal * 100)

        numerator = discount_paise * subtotal_paise

        base_allocation = numerator // total_paise
        remainder = numerator % total_paise

        allocations_paise.append(base_allocation)
        remainders.append((remainder, index))

        allocated_paise += base_allocation

    # Distribute remaining paise by largest fractional remainder.
    remaining_paise = discount_paise - allocated_paise

    remainders.sort(
        key=lambda item: item[0],
        reverse=True
    )

    for _, index in remainders[:remaining_paise]:
        allocations_paise[index] += 1

    allocations = [
        (Decimal(paise) / Decimal("100")).quantize(
            Decimal("0.01")
        )
        for paise in allocations_paise
    ]

    if sum(allocations, Decimal("0.00")) != coupon_discount:
        raise CouponError(
            "Coupon discount allocation mismatch."
        )

    return allocations


@transaction.atomic
def consume_coupon_for_order(user, eligible_amount, order):
   
    # Call only inside the order creation transaction.

    # Locks the coupon, validates it again, creates CouponUsage,
    # increments used_count and attaches coupon to Order.
    

    applied = AppliedCoupon.objects.filter(
        user=user
    ).first()

    if not applied:
        order.coupon = None
        order.coupon_discount_amount = Decimal("0.00")
        order.save(
            update_fields=[
                "coupon",
                "coupon_discount_amount"
            ]
        )
        return Decimal("0.00")

    coupon = Coupon.objects.select_for_update().get(
        pk=applied.coupon_id
    )

    discount = validate_coupon(
        coupon,
        user,
        eligible_amount
    )

    CouponUsage.objects.create(
        coupon=coupon,
        user=user,
        order=order,
        discount_amount=discount
    )

    coupon.used_count += 1
    coupon.save(update_fields=["used_count"])

    order.coupon = coupon
    order.coupon_discount_amount = discount
    order.save(
        update_fields=[
            "coupon",
            "coupon_discount_amount"
        ]
    )

    applied.delete()

    return discount

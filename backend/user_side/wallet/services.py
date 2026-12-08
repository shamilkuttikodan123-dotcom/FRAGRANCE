
from decimal import Decimal, InvalidOperation
from django.db import transaction
from django.db.models import Sum
from django.core.exceptions import ValidationError

from user_side.checkout.models import (
    OrderItem,
    Wallet,
    WalletTransaction,
)


@transaction.atomic
def refund_to_wallet(
    *,
    order_item_id,
    amount,
    reason,
    related_cancellation=None,
    related_return=None,
    description=None,
):
    """
    Common refund function.

    Used by:
    1. Admin cancellation
    2. Admin return approval
    3. User cancellation
    4. User return approval (if applicable)

    Refund is credited to the customer's wallet only
    when the OrderItem payment status is Paid.
    """

    # --------------------------------------------------
    # 1. VALIDATE REFUND REASON
    # --------------------------------------------------

    allowed_reasons = [
        "CANCELLATION_REFUND",
        "RETURN_REFUND",
    ]

    if reason not in allowed_reasons:
        raise ValidationError("Invalid refund reason.")

    if reason == "CANCELLATION_REFUND" and not related_cancellation:
        raise ValidationError(
            "Cancellation reference is required."
        )

    if reason == "RETURN_REFUND" and not related_return:
        raise ValidationError(
            "Return request reference is required."
        )

    if related_cancellation and related_return:
        raise ValidationError(
            "Provide either cancellation or return reference, not both."
        )

    # --------------------------------------------------
    # 2. VALIDATE AMOUNT
    # --------------------------------------------------

    try:
        refund_amount = Decimal(str(amount))
    except (InvalidOperation, TypeError, ValueError):
        raise ValidationError("Invalid refund amount.")

    if not refund_amount.is_finite() or refund_amount <= Decimal("0.00"):
        raise ValidationError(
            "Refund amount must be greater than zero."
        )

    # --------------------------------------------------
    # 3. LOCK ORDER ITEM
    # --------------------------------------------------

    try:
        order_item = (
            OrderItem.objects
            .select_for_update()
            .select_related("order", "order__user")
            .get(pk=order_item_id)
        )
    except OrderItem.DoesNotExist:
        raise ValidationError("Order item not found.")

    order = order_item.order
    user = order.user

    # --------------------------------------------------
    # 4. CHECK DUPLICATE REFUND
    # --------------------------------------------------

    existing_refund_query = WalletTransaction.objects.filter(
        related_order_item=order_item,
        transaction_type="CREDIT",
        status="SUCCESS",
        reason=reason,
    )

    if related_cancellation:
        existing_refund_query = existing_refund_query.filter(
            related_cancellation=related_cancellation
        )

    if related_return:
        existing_refund_query = existing_refund_query.filter(
            related_return=related_return
        )

    existing_refund = existing_refund_query.first()

    if existing_refund:
        return {
            "success": True,
            "already_refunded": True,
            "refund_amount": existing_refund.amount,
            "transaction_reference": existing_refund.reference,
            "message": "This refund has already been processed.",
        }

    # --------------------------------------------------
    # 5. CHECK PAYMENT STATUS
    # --------------------------------------------------

    if order_item.payment_status != "Paid":
        return {
            "success": False,
            "refunded": False,
            "refund_amount": Decimal("0.00"),
            "message": (
                "Refund not required. "
                "The order item payment is not Paid."
            ),
        }

    # --------------------------------------------------
    # 6. CHECK TOTAL REFUND LIMIT
    # --------------------------------------------------

    previous_refunds = WalletTransaction.objects.filter(
        related_order_item=order_item,
        transaction_type="CREDIT",
        status="SUCCESS",
        reason__in=allowed_reasons,
    ).aggregate(
        total=Sum("amount")
    )["total"] or Decimal("0.00")

    refundable_amount = (
        Decimal(str(order_item.subtotal)) - previous_refunds
    )

    if refundable_amount <= Decimal("0.00"):
        raise ValidationError(
            "This order item has already been fully refunded."
        )

    if refund_amount > refundable_amount:
        raise ValidationError(
            f"Refund amount cannot exceed {refundable_amount}."
        )

    # --------------------------------------------------
    # 7. GET AND LOCK CUSTOMER WALLET
    # --------------------------------------------------

    wallet, created = Wallet.objects.get_or_create(
        user=user,
        defaults={
            "balance": Decimal("0.00"),
            "is_active": True,
        },
    )

    wallet = Wallet.objects.select_for_update().get(
        pk=wallet.pk
    )

    if not wallet.is_active:
        raise ValidationError(
            "Customer wallet is inactive."
        )

    # --------------------------------------------------
    # 8. CREDIT WALLET
    # --------------------------------------------------

    wallet.balance = (
        Decimal(str(wallet.balance)) + refund_amount
    )

    wallet.save(update_fields=["balance", "updated_at"])

    # --------------------------------------------------
    # 9. CREATE WALLET TRANSACTION
    # --------------------------------------------------

    wallet_transaction = WalletTransaction.objects.create(
        wallet=wallet,
        transaction_type="CREDIT",
        reason=reason,
        status="SUCCESS",
        amount=refund_amount,
        related_order=order,
        related_order_item=order_item,
        related_cancellation=related_cancellation,
        related_return=related_return,
        description=(
            description
            or f"Refund for order {order.order_number}"
        ),
    )

    # --------------------------------------------------
    # 10. UPDATE ORDER ITEM PAYMENT STATUS
    # --------------------------------------------------

    total_refunded = previous_refunds + refund_amount

    if total_refunded >= Decimal(str(order_item.subtotal)):
        order_item.payment_status = "Refunded"

        order_item.save(
            update_fields=["payment_status"]
        )

    # --------------------------------------------------
    # 11. RETURN RESULT
    # --------------------------------------------------

    return {
        "success": True,
        "already_refunded": False,
        "refund_amount": refund_amount,
        "wallet_balance": wallet.balance,
        "transaction_reference": wallet_transaction.reference,
        "payment_status": order_item.payment_status,
        "message": "Refund successfully credited to wallet.",
    }

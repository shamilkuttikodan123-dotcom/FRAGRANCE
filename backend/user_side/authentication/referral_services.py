
from decimal import Decimal

from django.db import transaction
from rest_framework.exceptions import ValidationError
from user_side.authentication.models import User

from user_side.checkout.models import (
    Wallet,
    WalletTransaction
)

from admin_side.referral.models import Referral, ReferralSettings


@transaction.atomic
def apply_referral_reward(referred_user, referral_code):

    referral_code = (referral_code or "").strip().upper()

    if not referral_code:
        return None

    # Lock referral settings
    settings_obj, created = ReferralSettings.objects.get_or_create(
        pk=1
    )

    settings_obj = ReferralSettings.objects.select_for_update().get(
        pk=settings_obj.pk
    )

    if not settings_obj.is_enabled:
        raise ValidationError({
            "referred_by_code": "Referral program is currently disabled."
        })

    # Find referrer
    referrer = User.objects.select_for_update().filter(
        referral_code__iexact=referral_code,
        role="customer",
        is_active=True,
        is_blocked=False
    ).first()

    if not referrer:
        raise ValidationError({
            "referred_by_code": "Invalid referral code."
        })

    # Prevent self referral
    if referrer.pk == referred_user.pk:
        raise ValidationError({
            "referred_by_code": "You cannot use your own referral code."
        })

    # Prevent duplicate referral
    if Referral.objects.filter(referred_user=referred_user).exists():
        raise ValidationError({
            "referred_by_code": "Referral has already been applied."
        })

    # Check referral limit
    referral_count = Referral.objects.filter(
        referrer=referrer
    ).count()

    if referral_count >= settings_obj.max_referrals_per_user:
        raise ValidationError({
            "referred_by_code": "This referral code has reached its usage limit."
        })

    reward_amount = Decimal(
        settings_obj.referrer_reward
    ).quantize(Decimal("0.01"))

    # Create referral record
    referral = Referral.objects.create(
        referrer=referrer,
        referred_user=referred_user,
        referrer_reward_amount=reward_amount,
        referrer_rewarded=False
    )

    # Zero reward means no wallet credit is required
    if reward_amount <= Decimal("0.00"):
        referral.referrer_rewarded = True
        referral.save(update_fields=["referrer_rewarded"])
        return referral

    # Create or get referrer's wallet
    wallet, created = Wallet.objects.get_or_create(
        user=referrer
    )

    # Lock wallet before updating balance
    wallet = Wallet.objects.select_for_update().get(
        pk=wallet.pk
    )

    if not wallet.is_active:
        raise ValidationError({
            "referred_by_code": "Referrer's wallet is inactive."
        })

    # Credit wallet
    wallet.balance = (
        wallet.balance + reward_amount
    ).quantize(Decimal("0.01"))

    wallet.save(
        update_fields=["balance", "updated_at"]
    )

    # Create successful wallet transaction
    wallet_transaction = WalletTransaction.objects.create(
        wallet=wallet,
        transaction_type=WalletTransaction.TransactionType.CREDIT,
        status=WalletTransaction.TransactionStatus.SUCCESS,
        reason=WalletTransaction.TransactionReason.REFERRAL_REWARD,
        amount=reward_amount,
        description=(
            f"Referral reward for inviting {referred_user.email}."
        )
    )

    # Update referral reward status
    referral.referrer_rewarded = True
    referral.referrer_wallet_transaction = wallet_transaction

    referral.save(
        update_fields=[
            "referrer_rewarded",
            "referrer_wallet_transaction"
        ]
    )

    return referral

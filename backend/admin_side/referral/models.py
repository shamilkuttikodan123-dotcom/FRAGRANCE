from django.db import models
from django.conf import settings
from django.db.models import Q, F
from django.core.validators import MinValueValidator

class ReferralSettings(models.Model):

    is_enabled = models.BooleanField(
        default=True
    )

    referrer_reward = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=100.00,
        validators=[MinValueValidator(0)]
    )


    max_referrals_per_user = models.PositiveIntegerField(
        default=10
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        db_table = 'referral_settings'

        constraints = [
            models.CheckConstraint(
                condition=Q(referrer_reward__gte=0),
                name='referrer_reward_nonnegative'
            ),
            models.CheckConstraint(
                condition=Q(max_referrals_per_user__gt=0),
                name='max_referrals_positive'
            )
        ]

    def __str__(self):
        return "Referral Settings"




class Referral(models.Model):

    referrer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='referrals_made'
    )

    referred_user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='referral_received'
    )

    # Reward amount snapshots

    referrer_reward_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

 

    # Reward credit status

    referrer_rewarded = models.BooleanField(
        default=False
    )

    # Wallet transaction references

    referrer_wallet_transaction = models.OneToOneField(
        'checkout.WalletTransaction',
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='referrer_referral_reward'
    )



    created_at = models.DateTimeField(
        auto_now_add=True
    )


    class Meta:
        db_table = 'referrals'
        ordering = ['-created_at']

        constraints = [
            models.CheckConstraint(
            condition=~Q(referrer=F('referred_user')),
            name='prevent_self_referral'
        ),

        models.CheckConstraint(
            condition=Q(referrer_reward_amount__gte=0),
            name='referrer_reward_amount_nonnegative'
        )
    ]

    def __str__(self):
        return f"{self.referrer} referred {self.referred_user}"
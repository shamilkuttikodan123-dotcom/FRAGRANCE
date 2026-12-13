
from celery import shared_task
from django.core.management import call_command


@shared_task(
    name="user_side.checkout.check_expired_razorpay_orders",
    ignore_result=True
)
def check_expired_razorpay_orders():
    call_command("expire_razorpay_orders")


from datetime import datetime, timedelta
from decimal import Decimal
import calendar

from django.core.paginator import Paginator
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from user_side.checkout.models import OrderItem
from admin_side.admin_auth.permission import IsCustomAdmin

from django.db.models import Sum, Count, F, DecimalField, ExpressionWrapper
from django.db.models.functions import TruncHour, TruncDay, TruncMonth
from django.contrib.auth import get_user_model
from django.utils import timezone
from user_side.checkout.models import Order, OrderItem
User = get_user_model()
from rest_framework.pagination import PageNumberPagination





# --------------------------------------------------
# PAGINATION
# --------------------------------------------------
ZERO = Decimal("0.00")
class SalesReportPagination(PageNumberPagination):

    page_size = 5
    page_size_query_param = None
    max_page_size = 5


# --------------------------------------------------
# DATE HELPERS
# --------------------------------------------------

def parse_date(value):

    try:
        return datetime.strptime(
            value,
            "%Y-%m-%d"
        ).date()

    except (ValueError, TypeError):
        return None


def get_report_dates(params):

    today = timezone.localdate()

    period = params.get(
        "period",
        "daily"
    ).lower()

    # ----------------------------------------------
    # DAILY
    # ----------------------------------------------

    if period == "daily":

        date_value = params.get("date")

        selected_date = (
            parse_date(date_value)
            if date_value
            else today
        )

        if not selected_date:

            raise ValueError(
                "Enter a valid date in YYYY-MM-DD format."
            )

        return period, selected_date, selected_date

    # ----------------------------------------------
    # WEEKLY
    # ----------------------------------------------

    elif period == "weekly":

        date_value = params.get("date")

        selected_date = (
            parse_date(date_value)
            if date_value
            else today
        )

        if not selected_date:

            raise ValueError(
                "Enter a valid date in YYYY-MM-DD format."
            )

        start_date = selected_date - timedelta(
            days=selected_date.weekday()
        )

        end_date = start_date + timedelta(days=6)

        return period, start_date, end_date

    # ----------------------------------------------
    # MONTHLY
    # ----------------------------------------------

    elif period == "monthly":

        month_value = params.get("month")

        if month_value:

            try:

                selected_month = datetime.strptime(
                    month_value,
                    "%Y-%m"
                ).date()

            except ValueError:

                raise ValueError(
                    "Enter a valid month in YYYY-MM format."
                )

        else:

            selected_month = today.replace(day=1)

        year = selected_month.year
        month = selected_month.month

        start_date = datetime(
            year,
            month,
            1
        ).date()

        last_day = calendar.monthrange(
            year,
            month
        )[1]

        end_date = datetime(
            year,
            month,
            last_day
        ).date()

        return period, start_date, end_date

    # ----------------------------------------------
    # YEARLY
    # ----------------------------------------------

    elif period == "yearly":

        try:

            year = int(
                params.get("year", today.year)
            )

            if year < 2000 or year > 2100:
                raise ValueError

        except (ValueError, TypeError):

            raise ValueError(
                "Enter a valid year."
            )

        start_date = datetime(
            year,
            1,
            1
        ).date()

        end_date = datetime(
            year,
            12,
            31
        ).date()

        return period, start_date, end_date

    # ----------------------------------------------
    # CUSTOM DATE RANGE
    # ----------------------------------------------

    elif period == "custom":

        start_date = parse_date(
            params.get("start_date")
        )

        end_date = parse_date(
            params.get("end_date")
        )

        if not start_date or not end_date:

            raise ValueError(
                "Custom report requires start_date and end_date."
            )

        if start_date > end_date:

            raise ValueError(
                "Start date cannot be after end date."
            )

        if (end_date - start_date).days > 3660:

            raise ValueError(
                "Selected date range is too large."
            )

        return period, start_date, end_date

    # ----------------------------------------------
    # INVALID PERIOD
    # ----------------------------------------------

    raise ValueError(
        "Invalid period. Use daily, weekly, monthly, yearly or custom."
    )


# --------------------------------------------------
# MONEY HELPER
# --------------------------------------------------

def money(value):

    if value is None:
        return ZERO

    return Decimal(
        str(value)
    ).quantize(
        Decimal("0.01")
    )


# --------------------------------------------------
# SALES REPORT
# --------------------------------------------------

def build_sales_report(params, request):

    period, start_date, end_date = get_report_dates(
        params
    )

    # ----------------------------------------------
    # TOTAL ORDERS
    #
    # Count all orders created within selected range.
    # Includes Pending, Processing, Shipped,
    # Delivered, Cancelled etc.
    # ----------------------------------------------

    total_orders = Order.objects.filter(
        created_at__date__gte=start_date,
        created_at__date__lte=end_date
    ).count()

    # ----------------------------------------------
    # PENDING ORDER ITEMS
    #
    # Pending items are filtered using created_at
    # because they do not have a delivery date.
    # ----------------------------------------------

    pending_order_items = OrderItem.objects.filter(
        status="Pending",
        created_at__date__gte=start_date,
        created_at__date__lte=end_date
    )

    pending_order_items_count = pending_order_items.count()

    # ----------------------------------------------
    # DELIVERED ORDER ITEMS
    #
    # Only Delivered items are included.
    # Returned / Cancelled items are excluded.
    # Delivery date is used for filtering.
    # ----------------------------------------------

    delivered_items = (
        OrderItem.objects
        .filter(
            status="Delivered",
            delivered_at__isnull=False,
            delivered_at__date__gte=start_date,
            delivered_at__date__lte=end_date,
        )
        .select_related(
            "order",
            "order__user"
        )
        .order_by(
            "-delivered_at",
            "-id"
        )
    )

    # ----------------------------------------------
    # SUMMARY VARIABLES
    # ----------------------------------------------

    delivered_order_items_count = 0

    gross_amount = ZERO

    product_discount = ZERO

    coupon_discount = ZERO

    total_discount = ZERO

    net_sales = ZERO

    item_rows = []

    # ----------------------------------------------
    # PROCESS ALL DELIVERED ITEMS
    #
    # IMPORTANT:
    # Calculate summary before pagination.
    # ----------------------------------------------

    for item in delivered_items:

        quantity = item.quantity or 0

        if quantity <= 0:
            continue

        delivered_order_items_count += 1

        # ------------------------------------------
        # ORIGINAL GROSS AMOUNT
        # ------------------------------------------

        original_unit_price = money(
            item.original_unit_price
        )

        item_gross = money(
            original_unit_price * quantity
        )

        # ------------------------------------------
        # AMOUNT AFTER PRODUCT DISCOUNT
        # ------------------------------------------

        item_subtotal = money(
            item.subtotal
        )

        # ------------------------------------------
        # PRODUCT DISCOUNT
        # ------------------------------------------

        item_product_discount = max(
            item_gross - item_subtotal,
            ZERO
        )

        # ------------------------------------------
        # COUPON DISCOUNT
        # ------------------------------------------

        item_coupon_discount = money(
            item.coupon_discount_amount
        )

        item_coupon_discount = min(
            max(item_coupon_discount, ZERO),
            item_subtotal
        )

        # ------------------------------------------
        # TOTAL DISCOUNT
        # ------------------------------------------

        item_total_discount = (
            item_product_discount
            + item_coupon_discount
        )

        # ------------------------------------------
        # NET SALES
        # ------------------------------------------

        item_net_sales = (
            item_gross - item_total_discount
        )

        # ------------------------------------------
        # UPDATE SUMMARY
        # ------------------------------------------

        gross_amount += item_gross

        product_discount += item_product_discount

        coupon_discount += item_coupon_discount

        total_discount += item_total_discount

        net_sales += item_net_sales

        # ------------------------------------------
        # DELIVERED DATE
        # ------------------------------------------

        delivered_date = timezone.localtime(
            item.delivered_at
        ).date()

        # ------------------------------------------
        # TABLE ROW
        # ------------------------------------------

        row = {

            "order_number": item.order.order_number,

            "customer_email": item.order.user.email,

            "payment_method": item.order.payment_method,

            "delivered_date": delivered_date,

            "product_name": item.product_name,

            "size": item.product_size_value,

            "quantity": quantity,

            "gross_amount": str(item_gross),

            "product_discount": str(
                item_product_discount
            ),

            "coupon_discount": str(
                item_coupon_discount
            ),

            "total_discount": str(
                item_total_discount
            ),

            "net_sales": str(
                item_net_sales
            ),
        }

        item_rows.append(row)

    # ----------------------------------------------
    # PAGINATION
    #
    # Only delivered item table is paginated.
    # Summary is NOT affected by pagination.
    # ----------------------------------------------

    paginator = SalesReportPagination()

    paginated_items = paginator.paginate_queryset(
        item_rows,
        request
    )

    current_page = paginator.page

    # ----------------------------------------------
    # FINAL RESPONSE
    # ----------------------------------------------

    return {

        "period": period,

        "start_date": start_date.isoformat(),

        "end_date": end_date.isoformat(),

        # ------------------------------------------
        # SUMMARY
        # ------------------------------------------

        "summary": {

            "total_orders": total_orders,

            "pending_order_items": pending_order_items_count,

            "completed_order_items": delivered_order_items_count,

            "gross_amount": str(gross_amount),

            "coupon_discount": str(coupon_discount),

            "product_discount": str(product_discount),

            "total_discount": str(total_discount),

            "net_sales": str(net_sales),
        },

        # ------------------------------------------
        # PAGINATION
        # ------------------------------------------

        "pagination": {

            "count": current_page.paginator.count,

            "total_pages": current_page.paginator.num_pages,

            "current_page": current_page.number,

            "page_size": 5,

            "next": (
                current_page.next_page_number()
                if current_page.has_next()
                else None
            ),

            "previous": (
                current_page.previous_page_number()
                if current_page.has_previous()
                else None
            ),
        },

        # ------------------------------------------
        # DELIVERED ORDER ITEMS
        # ------------------------------------------

        "items": paginated_items,
    }


# --------------------------------------------------
# ADMIN SALES REPORT API
# --------------------------------------------------

class AdminSalesReportAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def get(self, request):

        try:

            report = build_sales_report(
                request.query_params,
                request
            )

            return Response(
                report,
                status=status.HTTP_200_OK
            )

        except ValueError as error:

            return Response(
                {
                    "detail": str(error)
                },
                status=status.HTTP_400_BAD_REQUEST
            )









class BestSellingProductPagination(PageNumberPagination):

    page_size = 5
    page_size_query_param = None
    max_page_size = 5



# --------------------------------------------------
# DATE HELPERS
# --------------------------------------------------

def dashboard_parse_date(value):
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None


def get_dashboard_dates(params):

    today = timezone.localdate()
    period = params.get("period", "monthly").lower()

    if period == "daily":

        selected_date = (
            dashboard_parse_date(params.get("date"))
            if params.get("date")
            else today
        )

        if not selected_date:
            raise ValueError("Enter a valid date in YYYY-MM-DD format.")

        return period, selected_date, selected_date

    elif period == "weekly":

        selected_date = (
            dashboard_parse_date(params.get("date"))
            if params.get("date")
            else today
        )

        if not selected_date:
            raise ValueError("Enter a valid date in YYYY-MM-DD format.")

        start_date = selected_date - timedelta(
            days=selected_date.weekday()
        )

        end_date = start_date + timedelta(days=6)

        return period, start_date, end_date

    elif period == "monthly":

        month_value = params.get("month")

        if month_value:
            try:
                selected_month = datetime.strptime(
                    month_value, "%Y-%m"
                ).date()
            except ValueError:
                raise ValueError("Enter a valid month in YYYY-MM format.")
        else:
            selected_month = today.replace(day=1)

        start_date = selected_month.replace(day=1)

        last_day = calendar.monthrange(
            selected_month.year,
            selected_month.month
        )[1]

        end_date = selected_month.replace(day=last_day)

        return period, start_date, end_date

    elif period == "yearly":

        try:
            year = int(params.get("year", today.year))

            if year < 2000 or year > 2100:
                raise ValueError

        except (ValueError, TypeError):
            raise ValueError("Enter a valid year.")

        return (
            period,
            datetime(year, 1, 1).date(),
            datetime(year, 12, 31).date()
        )

    elif period == "custom":

        start_date = dashboard_parse_date(
            params.get("start_date")
        )

        end_date = dashboard_parse_date(
            params.get("end_date")
        )

        if not start_date or not end_date:
            raise ValueError(
                "Custom period requires start_date and end_date."
            )

        if start_date > end_date:
            raise ValueError(
                "Start date cannot be after end date."
            )

        if (end_date - start_date).days > 3660:
            raise ValueError("Selected date range is too large.")

        return period, start_date, end_date

    raise ValueError(
        "Use daily, weekly, monthly, yearly or custom."
    )


# --------------------------------------------------
# DELIVERED ITEM QUERY
# --------------------------------------------------

def get_dashboard_delivered_items(start_date, end_date):

    return (
        OrderItem.objects
        .filter(
            status="Delivered",
            delivered_at__isnull=False,
            delivered_at__date__gte=start_date,
            delivered_at__date__lte=end_date,
        )
        .select_related(
            "order",
            "product",
            "product__category"
        )
        .prefetch_related("product__images")
        .order_by("delivered_at")
    )


# --------------------------------------------------
# SALES VALUE EXPRESSION
# --------------------------------------------------

def get_net_sales_expression():

    return ExpressionWrapper(
        F("subtotal") - F("coupon_discount_amount"),
        output_field=DecimalField(
            max_digits=12,
            decimal_places=2
        )
    )


# --------------------------------------------------
# SALES SUMMARY
# --------------------------------------------------

def get_dashboard_sales_summary():

    # -----------------------------------------
    # ALL ORDER ITEMS - ALL TIME
    # -----------------------------------------

    order_items = OrderItem.objects.all()

    # -----------------------------------------
    # TOTAL ORDER ITEMS
    # -----------------------------------------

    total_order_items = order_items.count()

    # -----------------------------------------
    # DELIVERED ORDER ITEMS
    # -----------------------------------------

    delivered_items = order_items.filter(
        status="Delivered",
        delivered_at__isnull=False
    )

    delivered_order_items = delivered_items.count()

    # -----------------------------------------
    # TOTAL SALES - ALL TIME
    # -----------------------------------------

    total_sales = ZERO

    for item in delivered_items:

        quantity = item.quantity or 0

        if quantity <= 0:
            continue

        item_subtotal = Decimal(
            str(item.subtotal or 0)
        )

        item_coupon_discount = Decimal(
            str(item.coupon_discount_amount or 0)
        )

        item_coupon_discount = min(
            max(item_coupon_discount, ZERO),
            item_subtotal
        )

        total_sales += (
            item_subtotal - item_coupon_discount
        )

    # -----------------------------------------
    # PENDING ORDER ITEMS
    # -----------------------------------------

    pending_order_items = order_items.filter(
        status="Pending"
    ).count()

    # -----------------------------------------
    # RESPONSE
    # -----------------------------------------

    return {
        "total_sales": str(
            total_sales.quantize(Decimal("0.01"))
        ),

        "total_order_items": total_order_items,

        "delivered_order_items": delivered_order_items,

        "pending_order_items": pending_order_items,
    }


# --------------------------------------------------
# CUSTOMER SUMMARY
# --------------------------------------------------

def get_dashboard_customer_summary():

    customers = User.objects.filter(role="customer")

    total_customers = customers.count()

    active_customers = customers.filter(
        is_active=True,
        is_blocked=False
    ).count()

    blocked_customers = customers.filter(
        is_blocked=True
    ).count()

    return {
        "total_customers": total_customers,
        "active_customers": active_customers,
        "blocked_customers": blocked_customers,
    }


# --------------------------------------------------
# ORDER ITEM STATUS OVERVIEW
# --------------------------------------------------

def get_order_status_overview(start_date, end_date):

    statuses = [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
        "Returned",
    ]

    status_counts = {
        value: 0 for value in statuses
    }

    status_queryset = (
        OrderItem.objects
        .filter(
            created_at__date__gte=start_date,
            created_at__date__lte=end_date
        )
        .values("status")
        .annotate(total=Count("id"))
    )

    for row in status_queryset:

        status_name = row["status"]

        if status_name in status_counts:
            status_counts[status_name] = row["total"]

    return {
        "total_order_items": sum(status_counts.values()),

        "statuses": [
            {
                "status": status_name,
                "count": count
            }
            for status_name, count in status_counts.items()
        ]
    }


# --------------------------------------------------
# SALES OVERVIEW CHART
# --------------------------------------------------

def get_sales_chart(period, start_date, end_date):

    delivered_items = (
        OrderItem.objects
        .filter(
            status="Delivered",
            delivered_at__isnull=False,
            delivered_at__date__gte=start_date,
            delivered_at__date__lte=end_date
        )
    )

    # Daily: hourly bars
    if period == "daily":
        trunc_function = TruncHour("delivered_at")

    # Weekly: daily bars
    elif period == "weekly":
        trunc_function = TruncDay("delivered_at")

    # Monthly: daily bars
    elif period == "monthly":
        trunc_function = TruncDay("delivered_at")

    # Yearly: monthly bars
    elif period == "yearly":
        trunc_function = TruncMonth("delivered_at")

    # Custom: daily or monthly based on selected range
    else:
        if (end_date - start_date).days <= 31:
            trunc_function = TruncDay("delivered_at")
        else:
            trunc_function = TruncMonth("delivered_at")

    chart_data = (
        delivered_items
        .annotate(
            date_group=trunc_function
        )
        .values("date_group")
        .annotate(
            sales=Sum(get_net_sales_expression()),
            orders=Count("order_id", distinct=True),
            products_sold=Sum("quantity")
        )
        .order_by("date_group")
    )

    result = []

    for row in chart_data:

        date_value = row["date_group"]

        if period == "daily":
            label = timezone.localtime(date_value).strftime("%I %p")
        elif period == "yearly":
            label = date_value.strftime("%b")
        else:
            label = date_value.strftime("%d %b")

        result.append({
            "label": label,
            "sales": str(row["sales"] or ZERO),
            "orders": row["orders"] or 0,
            "products_sold": row["products_sold"] or 0,
        })

    return result


# --------------------------------------------------
# BEST SELLING PRODUCTS - TOP 10
# --------------------------------------------------

def get_best_selling_products(delivered_items):

    product_data = {}

    for item in delivered_items:

        quantity = item.quantity or 0

        if quantity <= 0:
            continue

        product = item.product

        # Skip product if its original product was deleted
        if not product:
            continue

        product_id = product.id

        item_subtotal = Decimal(str(item.subtotal or 0))

        coupon_discount = Decimal(
            str(item.coupon_discount_amount or 0)
        )

        coupon_discount = min(
            max(coupon_discount, ZERO),
            item_subtotal
        )

        item_revenue = item_subtotal - coupon_discount

        if product_id not in product_data:

            primary_image = next(
                (
                    image.image_url
                    for image in product.images.all()
                    if image.is_primary
                ),
                None
            )

            product_data[product_id] = {
                "product_id": product.id,
                "product_name": product.product_name,
                "category": product.category.category_name,
                "image_url": primary_image,
                "products_sold": 0,
                "revenue": ZERO,
            }

        product_data[product_id]["products_sold"] += quantity

        product_data[product_id]["revenue"] += item_revenue

    sorted_products = sorted(
        product_data.values(),
        key=lambda x: x["products_sold"],
        reverse=True
    )[:10]

    for index, product in enumerate(sorted_products, start=1):

        product["rank"] = index

        product["revenue"] = str(
            product["revenue"].quantize(Decimal("0.01"))
        )

    return sorted_products


# --------------------------------------------------
# BEST SELLING CATEGORIES - TOP 5
# --------------------------------------------------

def get_best_selling_categories(delivered_items):

    category_data = {}

    for item in delivered_items:

        quantity = item.quantity or 0

        if quantity <= 0:
            continue

        product = item.product

        if not product:
            continue

        category = product.category

        if not category:
            continue

        category_id = category.id

        item_subtotal = Decimal(str(item.subtotal or 0))

        coupon_discount = Decimal(
            str(item.coupon_discount_amount or 0)
        )

        coupon_discount = min(
            max(coupon_discount, ZERO),
            item_subtotal
        )

        item_revenue = item_subtotal - coupon_discount

        if category_id not in category_data:

            category_data[category_id] = {
                "category_id": category.id,
                "category_name": category.category_name,
                "products_sold": 0,
                "revenue": ZERO,
            }

        category_data[category_id]["products_sold"] += quantity

        category_data[category_id]["revenue"] += item_revenue

    sorted_categories = sorted(
        category_data.values(),
        key=lambda x: x["products_sold"],
        reverse=True
    )[:5]

    for index, category in enumerate(sorted_categories, start=1):

        category["rank"] = index

        category["revenue"] = str(
            category["revenue"].quantize(Decimal("0.01"))
        )

    return sorted_categories



# --------------------------------------------------
# ALL-TIME DELIVERED ITEM QUERY
# --------------------------------------------------

def get_all_time_delivered_items():

    return (
        OrderItem.objects
        .filter(
            status="Delivered",
            delivered_at__isnull=False
        )
        .select_related(
            "order",
            "product",
            "product__category"
        )
        .prefetch_related("product__images")
        .order_by("delivered_at")
    )
# --------------------------------------------------
# ADMIN DASHBOARD API
# --------------------------------------------------

class AdminDashboardAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def get(self, request):

        try:

            period, start_date, end_date = get_dashboard_dates(
                request.query_params
            )

            delivered_items = list(
                get_dashboard_delivered_items(
                    start_date,
                    end_date
                )
            )
            # All-time items for Best Selling sections
            all_time_delivered_items = list(
                get_all_time_delivered_items()
            )

            best_selling_products = get_best_selling_products(
                    all_time_delivered_items
                )

            product_pagination = BestSellingProductPagination()

            paginated_products = product_pagination.paginate_queryset(
                best_selling_products,
                request
            )

            response_data = {

                "period": period,

                "start_date": start_date.isoformat(),

                "end_date": end_date.isoformat(),

                # First row
                "sales_summary": get_dashboard_sales_summary(),

                # Second row
                "customer_summary": get_dashboard_customer_summary(),

                # Third row
                "sales_overview": get_sales_chart(
                    period,
                    start_date,
                    end_date
                ),

                "order_status_overview": get_order_status_overview(
                    start_date,
                    end_date
                ),

                # Fourth row
                "best_selling_products": {
                        "count": len(best_selling_products),
                        "results": paginated_products,
                    },

                "best_selling_categories": get_best_selling_categories(
                    all_time_delivered_items
                ),
            }

            return Response(
                response_data,
                status=status.HTTP_200_OK
            )

        except ValueError as error:

            return Response(
                {"detail": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )

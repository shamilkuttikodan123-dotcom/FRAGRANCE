
from django.db import transaction

from admin_side.products.models import ProductSize

def update_primary_variant_after_stock_change(product):

    # If the current primary variant becomes out of stock,
    # promote the next active, in-stock variant.

    # If all variants are out of stock, keep the existing
    # primary variant unchanged.

    variants = list(
        ProductSize.objects.select_for_update().filter(
            product=product
        ).order_by('id')
    )

    # Find current primary variant
    current_primary = next(
        (variant for variant in variants if variant.is_primary),
        None
    )

    # Current primary still has stock: no change needed
    if (
        current_primary
        and current_primary.stock_quantity > 0
    ):
        return

    # Find next active variant with available stock
    next_primary = next(
        (
            variant
            for variant in variants
            if variant.is_active
            and variant.stock_quantity > 0
        ),
        None
    )

    # All variants are out of stock.
    # Keep existing primary unchanged.
    if not next_primary:
        return

    # Remove old primary first
    if current_primary:

        current_primary.is_primary = False

        current_primary.save(
            update_fields=['is_primary']
        )

    # Set new primary
    next_primary.is_primary = True

    next_primary.save(
        update_fields=['is_primary']
    )

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("products", "0009_productsize_unique_primary_variant_per_product"),
        ("wishlist", "0001_initial"),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name="wishlistitem",
            name="unique_wishlist_product",
        ),

        migrations.RemoveField(
            model_name="wishlistitem",
            name="product",
        ),

        migrations.AddField(
            model_name="wishlistitem",
            name="product_size",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name="wishlist_items",
                to="products.productsize",
            ),
        ),

        migrations.AddConstraint(
            model_name="wishlistitem",
            constraint=models.UniqueConstraint(
                fields=("wishlist", "product_size"),
                name="unique_wishlist_product_size",
            ),
        ),
    ]
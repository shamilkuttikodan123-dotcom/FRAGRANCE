from rest_framework import serializers
from django.db import transaction
from decimal import Decimal
import re
import cloudinary.uploader
from django.db.models import Sum
from .models import Product, ProductImage, ProductSize
from admin_side.category.models import Category






# Admin product list serializers

class AdminProductListSerializer(serializers.ModelSerializer):

    image = serializers.SerializerMethodField()
    product_total_quantity = serializers.IntegerField(read_only=True)

    category_name = serializers.CharField(
        source='category.category_name',
        read_only=True
    )

    offer_percentage = serializers.DecimalField(
        source='product_offer_percentage',
        max_digits=5,
        decimal_places=2,
        read_only=True
    )

    class Meta:
        model = Product
        fields = [
            'id',
            'product_name',
            'image',
            'category_name',
            'offer_percentage',
            'is_product_offer_active',
            'product_total_quantity',
            'status',
            'is_active',

        ]

    def get_image(self, obj):

        primary_image = obj.images.filter(
            is_primary=True
        ).first()

        if primary_image:
            return primary_image.image_url

        latest_image = obj.images.order_by(
            '-created_at'
        ).first()

        return latest_image.image_url if latest_image else None






#  ADMIN PRODUCT DETAIL SERIALIZER

class ProductImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = ProductImage
        fields = [
            'id',
            'image_url',
            'public_id',
            'is_primary',
            'created_at',
        ]




class ProductSizeSerializer(serializers.ModelSerializer):

    class Meta:
        model = ProductSize
        fields = [
            'id',
            'size',
            'price',
            'stock_quantity',
            'is_primary',
            'is_active',
            'created_at',
            'updated_at',
        ]


class AdminProductDetailSerializer(serializers.ModelSerializer):

    category_name = serializers.CharField(
        source='category.category_name',
        read_only=True
    )

    images = ProductImageSerializer(
        many=True,
        read_only=True
    )

    sizes = ProductSizeSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Product
        fields = [
            'id',
            'product_name',
            'description',
            'category',
            'category_name',
            'is_product_offer_active',
            'product_offer_percentage',
            'max_purchase_quantity',
            'status',
            'is_active',
            'images',
            'sizes',
            'created_at',
            'updated_at',
        ]



#  ADMIN PRODUCT CREATE SERIALIZER


class ProductImageCreateSerializer(serializers.Serializer):

    image = serializers.ImageField()

    is_primary = serializers.BooleanField(default=False)




class ProductSizeCreateSerializer(serializers.ModelSerializer):

    class Meta:
        model = ProductSize
        fields = [
            'size',
            'price',
            'stock_quantity',
            'is_primary',
            'is_active',
        ]

    # Size Validation
    def validate_size(self, value):

        if value <= 0:
            raise serializers.ValidationError(
                'Size must be greater than 0.'
            )
        if not value:
            raise serializers.ValidationError(
                'Size is required.'
            )

        if value < 1:
            raise serializers.ValidationError(
                'Size must contain at least 1 character.'
            )

        return value

    # Price Validation
    def validate_price(self, value):

        if value <= 0:
            raise serializers.ValidationError(
                'Price must be greater than 0.'
            )

        return value

    # Stock Quantity Validation
    def validate_stock_quantity(self, value):

        if value < 0:
            raise serializers.ValidationError(
                'Stock quantity cannot be negative.'
            )

        return value






def set_primary_variant(sizes):

    active_variants = [
        item for item in sizes
        if item.get('is_active', True)
    ]

    if not active_variants:
        raise serializers.ValidationError(
            'At least one variant must be active.'
        )

    primary_variants = [
        item for item in sizes
        if item.get('is_primary', False)
    ]

    if len(primary_variants) != 1:
        raise serializers.ValidationError(
            'Exactly one primary variant is required.'
        )

    current_primary = primary_variants[0]

    # Check whether current primary is active and has stock
    current_primary_available = (
        current_primary.get('is_active', True)
        and current_primary.get('stock_quantity', 0) > 0
    )

    # If current primary is unavailable,
    # find another active variant with stock
    if not current_primary_available:

        available_variants = [
            item for item in active_variants
            if item.get('stock_quantity', 0) > 0
        ]

        if available_variants:
            new_primary = available_variants[0]

        elif not current_primary.get('is_active', True):
            # No variant has stock, but primary is inactive.
            # Select another active variant as primary.
            new_primary = active_variants[0]

        else:
            # All active variants have zero stock.
            # Keep the existing active primary.
            new_primary = current_primary

    else:
        new_primary = current_primary

    # Set exactly one primary variant
    for item in sizes:
        item['is_primary'] = (item is new_primary)

    return sizes


def update_product_stock_status(product):

    total_stock = product.sizes.filter(
        is_active=True
    ).aggregate(
        total=Sum('stock_quantity')
    )['total'] or 0

    # Update total quantity
    product.product_total_quantity = total_stock

    # Update stock status
    if total_stock == 0:
        product.status = 'Out of Stock'
    else:
        product.status = 'In Stock'

    # Save both fields
    product.save(
        update_fields=[
            'product_total_quantity',
            'status',
            'updated_at'
        ]
    )







class AdminProductCreateSerializer(serializers.ModelSerializer):

    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.filter(status='Active')
    )
    is_active = serializers.BooleanField(default=True)

    images = ProductImageCreateSerializer(
        many=True,
        write_only=True,
        min_length=3
    )

    sizes = ProductSizeCreateSerializer(
        many=True,
        write_only=True,
        min_length=1
    )

    class Meta:
        model = Product
        fields = [
            'category',
            'product_name',
            'description',
            'is_product_offer_active',
            'product_offer_percentage',
            'max_purchase_quantity',
            'is_active',
            'images',
            'sizes',
        ]

    # Product Name Validation
    def validate_product_name(self, value):

        value = value.strip()

        if not re.fullmatch(r'[A-Za-z]+(?:[ \-–]+[A-Za-z]+)*', value):
            raise serializers.ValidationError(
                'Product name must contain letters, spaces, and hyphens only.'
            )
        if len(value) < 3:
            raise serializers.ValidationError(
                'Product name must contain at least 3 characters.'
            )

        return value

    # Description Validation
    def validate_description(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                'Product description is required.'
            )

        if len(value) < 7:
            raise serializers.ValidationError(
                'Description must contain at least 7 characters.'
            )
        if value and not re.search(r'[a-zA-Z0-9]', value):
            raise serializers.ValidationError(
                'Description must contain letters or numbers.'
            )

        return value

    def validate_max_purchase_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError(
                'Maximum purchase quantity must be at least 1.'
            )
        return value


    # Offer Validation
    def validate(self, attrs):

        offer_active = attrs.get(
            'is_product_offer_active',
            False
        )

        offer_percentage = attrs.get(
            'product_offer_percentage',
            Decimal('0.00')
        )

        if offer_active:

            if offer_percentage <= 0 or offer_percentage > 100:
                raise serializers.ValidationError({
                    'product_offer_percentage':
                    'Offer percentage must be between 1 and 100.'
                })

        else:
            attrs['product_offer_percentage'] = Decimal('0.00')

        return attrs


    def validate_sizes(self, sizes):

        size_values = [
            item['size'] for item in sizes
        ]

        if len(size_values) != len(set(size_values)):
            raise serializers.ValidationError(
                'Duplicate variant sizes are not allowed.'
            )

        return set_primary_variant(sizes)

    # Image Validation
    def validate_images(self, images):

        primary_count = 0

        for item in images:
            if item.get('is_primary', False):
                primary_count += 1

        if primary_count > 1:
            raise serializers.ValidationError(
                'Only one primary image is allowed.'
            )

        if primary_count != 1:
            raise serializers.ValidationError(
                'Exactly one primary image is required.'
            )

        return images

    # Create Product
    @transaction.atomic
    def create(self, validated_data):

        images_data = validated_data.pop('images')
        sizes_data = validated_data.pop('sizes')

        product = Product.objects.create(
            **validated_data
        )

        uploaded_public_ids = []

        try:

            #Upload Images to Cloudinary
            for image_data in images_data:

                result = cloudinary.uploader.upload(
                    image_data['image'],
                    folder='fragrance/products',
                    resource_type='image'
                )

                public_id = result['public_id']

                uploaded_public_ids.append(public_id)

                ProductImage.objects.create(
                    product=product,
                    image_url=result['secure_url'],
                    public_id=public_id,
                    is_primary=image_data['is_primary']
                )




            







            # Create Variants
            for size_data in sizes_data:

                ProductSize.objects.create(
                    product=product,
                    **size_data
                )
            update_product_stock_status(product)

        except Exception:

            # Cleanup uploaded Cloudinary images
            for public_id in uploaded_public_ids:

                try:
                    cloudinary.uploader.destroy(public_id)
                except Exception:
                    pass

            raise

        return product









class ProductImageEditSerializer(serializers.Serializer):

    id = serializers.IntegerField(required=False)

    image = serializers.ImageField(required=False)

    is_primary = serializers.BooleanField(required=True)

    def validate(self, data):

        image_id = data.get('id')
        image_file = data.get('image')

        if not image_id and not image_file:
            raise serializers.ValidationError(
                'Image ID or new image file is required.'
            )

        return data



class ProductSizeEditSerializer(serializers.ModelSerializer):

    id = serializers.IntegerField(required=False)

    class Meta:
        model = ProductSize
        fields = [
            'id',
            'size',
            'price',
            'stock_quantity',
            'is_primary',
            'is_active',
        ]

    # Size Validation
    def validate_size(self, value):

        if value <= 0:
            raise serializers.ValidationError(
                'Size must be greater than 0.'
            )

        return value

    # Price Validation
    def validate_price(self, value):

        if value <= 0:
            raise serializers.ValidationError(
                'Price must be greater than 0.'
            )

        return value

    # Stock Quantity Validation
    def validate_stock_quantity(self, value):

        if value < 0:
            raise serializers.ValidationError(
                'Stock quantity cannot be negative.'
            )

        return value


class AdminProductEditSerializer(serializers.ModelSerializer):

    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.filter(status='Active')
    )
    is_active = serializers.BooleanField(required=True)  



    images = ProductImageEditSerializer(many=True,required=True,allow_empty=False,min_length=3)
    sizes = ProductSizeEditSerializer(many=True,required=True,allow_empty=False,min_length=1)

    class Meta:
        model = Product
        fields = [
            'category',
            'product_name',
            'description',
            'is_product_offer_active',
            'product_offer_percentage',
            'is_active',
            'max_purchase_quantity',
            'images',
            'sizes',
        ]

    # Product Name Validation
    def validate_product_name(self, value):

        value = value.strip()

        if len(value) < 3:
            raise serializers.ValidationError(
                'Product name must contain at least 3 characters.'
            )

        if not re.fullmatch(r'[A-Za-z]+(?:[ \-–]+[A-Za-z]+)*', value):
            raise serializers.ValidationError(
                'Product name must contain letters, spaces, and hyphens only.'
            )

        return value

    # Description Validation
    def validate_description(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                'Product description is required.'
            )

        if len(value) < 7:
            raise serializers.ValidationError(
                'Description must contain at least 7 characters.'
            )

        if not re.search(r'[a-zA-Z0-9]', value):
            raise serializers.ValidationError(
                'Description must contain letters or numbers.'
            )

        return value

    # Offer Validation
    def validate(self, attrs):

        offer_active = attrs.get(
            'is_product_offer_active',
            self.instance.is_product_offer_active
        )

        offer_percentage = attrs.get(
            'product_offer_percentage',
            self.instance.product_offer_percentage
        )

        if offer_active:

            if offer_percentage <= 0 or offer_percentage > 100:
                raise serializers.ValidationError({
                    'product_offer_percentage':
                    'Offer percentage must be between 1 and 100.'
                })

        else:
            attrs['product_offer_percentage'] = Decimal('0.00')

        return attrs

    def validate_max_purchase_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError(
                'Maximum purchase quantity must be at least 1.'
            )
        return value

    # Image Validation
    def validate_images(self, images):

        image_ids = [item['id'] for item in images if 'id' in item]

        if len(image_ids) != len(set(image_ids)):
            raise serializers.ValidationError(
                'Duplicate image IDs are not allowed.'
            )

        primary_count = 0

        for item in images:
            if item.get('is_primary', False):
                primary_count += 1

        if primary_count > 1:
            raise serializers.ValidationError(
                'Only one primary image is allowed.'
            )

        if primary_count != 1:
            raise serializers.ValidationError(
                'Exactly one primary image is required.'
            )

        return images

        # Variant Validation

    def validate_sizes(self, sizes):

        size_values = [
            item['size'] for item in sizes
        ]

        if len(size_values) != len(set(size_values)):
            raise serializers.ValidationError(
                'Duplicate variant sizes are not allowed.'
            )

        return set_primary_variant(sizes)


    # Update Product + Images + Variants
    @transaction.atomic
    def update(self, instance, validated_data):

        images_data = validated_data.pop('images')
        sizes_data = validated_data.pop('sizes')

        # Existing IDs
        existing_image_ids = set(
            instance.images.values_list('id', flat=True)
        )

        existing_size_ids = set(
            instance.sizes.values_list('id', flat=True)
        )

        # Submitted IDs
        submitted_image_ids = {item['id'] for item in images_data if 'id' in item}

        submitted_size_ids = {item['id'] for item in sizes_data if 'id' in item }

        # Check image IDs belong to this product
        if not submitted_image_ids.issubset(existing_image_ids):
            raise serializers.ValidationError({
                'images': 'Invalid image ID for this product.'
            })

        # Check variant IDs belong to this product
        if not submitted_size_ids.issubset(existing_size_ids):
            raise serializers.ValidationError({
                'sizes': 'Invalid variant ID for this product.'
            })

        uploaded_public_ids = []
        cloudinary_delete_ids = []

        try:

            # Update Main Product
            for field, value in validated_data.items():
                setattr(instance, field, value)

            instance.save()

           

                        # Update / Create Images
            for image_data in images_data:

                image_data = image_data.copy()

                image_id = image_data.pop('id', None)
                uploaded_file = image_data.pop('image', None)

                if image_id:

                    # Get existing image
                    image = ProductImage.objects.get(
                        id=image_id,
                        product=instance
                    )

                    # Replace existing image if new file is provided
                    if uploaded_file:

                        result = cloudinary.uploader.upload(
                            uploaded_file,
                            folder='fragrance/products',
                            resource_type='image'
                        )

                        new_public_id = result['public_id']

                        uploaded_public_ids.append(new_public_id)

                        # Delete old Cloudinary image after DB commit
                        if image.public_id:
                            cloudinary_delete_ids.append(image.public_id)

                        image.image_url = result['secure_url']
                        image.public_id = new_public_id

                    image.is_primary = image_data.get(
                        'is_primary', False
                    )

                    image.save()

                else:

                    # Create new image
                    result = cloudinary.uploader.upload(
                        uploaded_file,
                        folder='fragrance/products',
                        resource_type='image'
                    )

                    new_public_id = result['public_id']

                    uploaded_public_ids.append(new_public_id)

                    ProductImage.objects.create(
                        product=instance,
                        image_url=result['secure_url'],
                        public_id=new_public_id,
                        is_primary=image_data.get(
                            'is_primary', False
                        )
                    )






            # Delete omitted old images
            omitted_images = instance.images.filter(
                id__in=existing_image_ids - submitted_image_ids
            )

            for image in omitted_images:

                cloudinary_delete_ids.append(
                    image.public_id
                )

                image.delete()


            # Delete omitted old variants
            instance.sizes.filter(
                id__in=existing_size_ids - submitted_size_ids
            ).delete()


            instance.sizes.filter(
                is_primary=True
            ).update(
                is_primary=False
            )


            # Update / Create Variants
            for size_data in sizes_data:

                size_data = size_data.copy()

                size_id = size_data.pop('id', None)

                if size_id:

                    size = ProductSize.objects.get(
                        id=size_id,
                        product=instance
                    )

                    for field, value in size_data.items():
                        setattr(size, field, value)

                    size.save()

                else:

                    ProductSize.objects.create(
                        product=instance,
                        **size_data
                    )

            update_product_stock_status(instance)


            

            # Delete old Cloudinary images only after DB commit
            def delete_old_cloudinary_images():

                for public_id in cloudinary_delete_ids:

                    try:
                        cloudinary.uploader.destroy(public_id)
                    except Exception:
                        pass

            transaction.on_commit(
                delete_old_cloudinary_images
            )

        except Exception:

            # Cleanup newly uploaded images if update fails
            for public_id in uploaded_public_ids:

                try:
                    cloudinary.uploader.destroy(public_id)
                except Exception:
                    pass

            raise

        return instance

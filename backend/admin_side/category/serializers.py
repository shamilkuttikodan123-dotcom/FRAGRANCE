
from rest_framework import serializers
from .models import Category

import cloudinary.uploader
import re

class CategorySerializer(serializers.ModelSerializer):

    image = serializers.ImageField(
        write_only=True,
        required=False
    )
    

    image_url = serializers.URLField(read_only=True)



    class Meta:
        model = Category

        fields = [
            'id',
            'category_name',
            'description',
            'status',
            'image',
            'image_url',
            'created_at',
            'updated_at',
            
        ]

        read_only_fields = [
            'id',
            'created_at',
            'updated_at',
        ]

    # Category Name Validation
    def validate_category_name(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Category name is required."
            )


        if not re.fullmatch(r'[a-zA-Z0-9 ]+', value):
            raise serializers.ValidationError(
                "Category name can only contain letters, numbers and spaces."
            )

        if len(value) < 3:
            raise serializers.ValidationError(
                "Category name must be at least 3 characters."
            )

        queryset = Category.objects.filter(
            category_name__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(
                pk=self.instance.pk
            )

        if queryset.exists():
            raise serializers.ValidationError(
                "This category name already exists."
            )

        return value

    # Description Validation
    def validate_description(self, value):

        if value is not None:

            value = value.strip()

            if not value:
                return None



            if not re.fullmatch(r'[a-zA-Z0-9 ]+', value):
                raise serializers.ValidationError(
                    "Description can only contain letters, numbers and spaces."
                )

            if len(value) < 3:
                raise serializers.ValidationError(
                    "Description must be at least 3 characters."
                )

        return value

    # Status Validation
    def validate_status(self, value):

        allowed_status = ['Active', 'Inactive']

        if value not in allowed_status:
            raise serializers.ValidationError(
                "Status must be either Active or Inactive."
            )

        return value

    # Image Validation
    def validate_image(self, value):

        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError(
                "Image size cannot exceed 5 MB."
            )

        allowed_types = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ]

        if value.content_type not in allowed_types:
            raise serializers.ValidationError(
                "Only JPG, PNG and WEBP images are allowed."
            )

        return value

    # Create Category
    def create(self, validated_data):

        image = validated_data.pop('image', None)

        uploaded_image = None

        try:

            if image:

                uploaded_image = cloudinary.uploader.upload(
                    image,
                    folder='fragrance/categories'
                )

                validated_data['image_url'] = uploaded_image['secure_url']

                validated_data['image_public_id'] = uploaded_image['public_id']

            category = Category.objects.create(**validated_data)

            return category

        except Exception:

            # Remove newly uploaded image if creation fails
            if uploaded_image:
                cloudinary.uploader.destroy(
                    uploaded_image['public_id']
                )

            raise serializers.ValidationError(
                "Unable to create category. Please try again."
            )

    # Update Category
    def update(self, instance, validated_data):

        image = validated_data.pop('image', None)

        old_public_id = instance.image_public_id

        uploaded_image = None

        try:

            # Upload new image
            if image:

                uploaded_image = cloudinary.uploader.upload(
                    image,
                    folder='fragrance/categories'
                )

                instance.image_url = uploaded_image['secure_url']

                instance.image_public_id = uploaded_image['public_id']

            # Update other fields
            for attr, value in validated_data.items():
                setattr(instance, attr, value)

            instance.save()

            # Delete old image after successful update
            if image and old_public_id:

                cloudinary.uploader.destroy(old_public_id)

            return instance

        except Exception:

            # Cleanup newly uploaded image if update fails
            if uploaded_image:
                cloudinary.uploader.destroy(
                    uploaded_image['public_id']
                )

            raise serializers.ValidationError(
                "Unable to update category. Please try again."
            )

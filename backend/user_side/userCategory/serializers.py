from rest_framework import serializers
from admin_side.category.models import Category


class PublicCategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = Category
        fields = [
            'id',
            'category_name',
            'description',
            'image_url',
        ]
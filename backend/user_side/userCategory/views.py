from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny

from .serializers import PublicCategorySerializer
from admin_side.category.models import Category
class PublicCategoryView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        categories = Category.objects.filter(
            status='Active'
        ).order_by('created_at')


        serializer = PublicCategorySerializer(
            categories,
            many=True
        )

        print("API Response:", serializer.data)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )
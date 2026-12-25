
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAdminUser,IsAuthenticatedOrReadOnly

from .models import Banner
from .serializers import BannerSerializer


class MainBannerView(APIView):

    permission_classes=[AllowAny]

    def get(self, request, pk=None):

        if pk is not None:
            try:
                banner = Banner.objects.get(
                    pk=pk,
                    is_active=True,
                    is_fragrance_note=False,
                    is_our_story=False
                )
            except Banner.DoesNotExist:
                return Response(
                    {"message": "Banner not found"},
                    status=status.HTTP_404_NOT_FOUND
                )

            serializer = BannerSerializer(banner)
            return Response(serializer.data, status=status.HTTP_200_OK)

        banners = Banner.objects.filter(
            is_active=True,
            is_fragrance_note=False,
            is_our_story=False
        ).order_by("sort_order")

        serializer = BannerSerializer(banners, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):

        serializer = BannerSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def put(self, request, pk):

        try:
            banner = Banner.objects.get(
                pk=pk,
            )
        except Banner.DoesNotExist:
            return Response(
                {"message": "Banner not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = BannerSerializer(banner, data=request.data)

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request, pk):

        try:
            banner = Banner.objects.get(
                pk=pk,
            )
        except Banner.DoesNotExist:
            return Response(
                {"message": "Banner not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = BannerSerializer(
            banner,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def delete(self, request, pk):

        try:
            banner = Banner.objects.get(
                pk=pk,
            )
        except Banner.DoesNotExist:
            return Response(
                {"message": "Banner not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        banner.delete()

        return Response(
            {"message": "Banner deleted successfully"},
            status=status.HTTP_200_OK
        )




class FragranceSectionView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        section = request.query_params.get("section")

        if section == "fragrance-notes":

            banners = Banner.objects.filter(
                is_active=True,
                is_fragrance_note=True
            ).order_by("sort_order").values("title", "image_url")

            return Response(
                list(banners),
                status=status.HTTP_200_OK
            )

        elif section == "our-story":

            banner = Banner.objects.filter(
                is_active=True,
                is_our_story=True
            ).order_by("sort_order").values("image_url").first()

            if not banner:
                return Response(
                    {"message": "Image not found"},
                    status=status.HTTP_404_NOT_FOUND
                )

            return Response(
                banner,
                status=status.HTTP_200_OK
            )

        return Response(
            {"message": "Invalid section"},
            status=status.HTTP_400_BAD_REQUEST
        )

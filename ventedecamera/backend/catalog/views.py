import hmac

from django.conf import settings
from django.db.models import Count, Q
from django.http import HttpResponse, HttpResponseForbidden
from rest_framework import filters, viewsets

from .merchant_feed import build_merchant_center_csv
from .models import Category, Product, Review
from .serializers import CategorySerializer, ProductDetailSerializer, ProductListSerializer, ReviewSerializer


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    """Active categories only, with their number of active products."""

    # Explicit order_by: Meta.ordering is ignored on GROUP BY (annotated) queries.
    queryset = (
        Category.objects.filter(is_active=True)
        .annotate(product_count=Count("products", filter=Q(products__is_active=True)))
        .order_by("sort_order", "name")
    )
    serializer_class = CategorySerializer
    lookup_field = "slug"


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Product.objects.filter(is_active=True).select_related("category").prefetch_related(
        "wood_options", "variants", "gallery_images", "reviews"
    )
    lookup_field = "slug"
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "brand", "sku", "gtin", "mpn", "description", "category__name"]
    ordering_fields = ["price", "created_at"]

    def get_serializer_class(self):
        if self.action == "retrieve":
            return ProductDetailSerializer
        return ProductListSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        category_slug = self.request.query_params.get("category")
        if category_slug and category_slug.lower() != "tous":
            qs = qs.filter(category__slug=category_slug)
        stock = self.request.query_params.get("stock")
        if stock:
            qs = qs.filter(stock=stock)
        max_price = self.request.query_params.get("max_price")
        if max_price:
            qs = qs.filter(price__lte=max_price)
        return qs


class ReviewViewSet(viewsets.ReadOnlyModelViewSet):
    """Shop-wide reviews (product is null) shown on every product page."""

    queryset = Review.objects.filter(is_published=True, product__isnull=True)
    serializer_class = ReviewSerializer


def merchant_feed_view(request):
    """Google Merchant Center product feed (CSV), public but protected by the
    MERCHANT_FEED_SECRET key in the URL: Google's scheduled fetch can't log in
    to the admin. Same content as the admin export."""
    key = request.GET.get("key", "")
    secret = settings.MERCHANT_FEED_SECRET
    if not secret or not hmac.compare_digest(key.encode(), secret.encode()):
        return HttpResponseForbidden("Invalid or missing key.")
    products = Product.objects.filter(is_active=True).select_related("category")
    response = HttpResponse(build_merchant_center_csv(products, request=request), content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = 'inline; filename="merchant-feed.csv"'
    response["X-Robots-Tag"] = "noindex"
    return response

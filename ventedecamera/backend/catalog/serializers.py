from rest_framework import serializers

from .models import (
    Category,
    FaqItem,
    Product,
    ProductImage,
    ProductVariant,
    ProductWoodOption,
    Review,
)


def _absolute_media_url(request, file_field, fallback_url=""):
    """Absolute URL of an uploaded file, or the external fallback URL, or None."""
    if file_field:
        url = file_field.url
        return request.build_absolute_uri(url) if request else url
    return fallback_url or None


class CategorySerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()
    # Annotated in CategoryViewSet — number of active products in the category.
    product_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "image", "product_count"]

    def get_image(self, obj):
        return _absolute_media_url(self.context.get("request"), obj.image, obj.image_url)


class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ["id", "label", "price", "unit"]


class FaqItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FaqItem
        fields = ["id", "question", "answer"]


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ["id", "author_name", "author_location", "rating", "text", "created_at"]


class ProductImageSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ["id", "url"]

    def get_url(self, obj):
        return _absolute_media_url(self.context.get("request"), obj.image, obj.image_url)


class ProductWoodOptionSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()
    essence_label = serializers.CharField(source="essence.label", read_only=True)
    length_label = serializers.CharField(source="length.label", read_only=True)
    unit = serializers.CharField(source="unit.label", read_only=True)

    class Meta:
        model = ProductWoodOption
        fields = ["id", "essence_label", "length_label", "unit", "price", "stock", "image"]

    def get_image(self, obj):
        return _absolute_media_url(self.context.get("request"), obj.image)


class ProductListSerializer(serializers.ModelSerializer):
    """Lightweight serializer used for catalog/list views."""

    category = serializers.CharField(source="category.name")
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    image = serializers.SerializerMethodField()
    rating = serializers.ReadOnlyField()
    review_count = serializers.ReadOnlyField()
    has_configurator = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = [
            "id",
            "slug",
            "name",
            "brand",
            "sku",
            "gtin",
            "mpn",
            "category",
            "category_slug",
            "condition",
            "length_cm",
            "width_cm",
            "height_cm",
            "format_label",
            "humidity",
            "price",
            "compare_at_price",
            "unit",
            "image",
            "badge",
            "description",
            "rating",
            "review_count",
            "stock",
            "delivery_estimate",
            "has_configurator",
            "created_at",
        ]

    def get_image(self, obj):
        return _absolute_media_url(self.context.get("request"), obj.image, obj.image_url)


class ProductDetailSerializer(ProductListSerializer):
    wood_options = ProductWoodOptionSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    faq_items = serializers.SerializerMethodField()
    gallery_images = ProductImageSerializer(many=True, read_only=True)
    long_description = serializers.SerializerMethodField()
    highlights = serializers.SerializerMethodField()
    accessories = serializers.SerializerMethodField()

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            "long_description",
            "highlights",
            "wood_options",
            "variants",
            "faq_items",
            "gallery_images",
            "accessories",
            "condition",
            "weight_grams",
            "length_cm",
            "width_cm",
            "height_cm",
            "color",
            "device_type",
            "resolution",
            "sensor_size",
            "connectivity",
            "warranty",
        ]

    def get_faq_items(self, obj):
        # FAQ commune à tout le site, la même sur chaque fiche produit.
        return FaqItemSerializer(FaqItem.objects.filter(is_published=True), many=True).data

    def get_long_description(self, obj):
        return obj.long_description_paragraphs()

    def get_highlights(self, obj):
        return obj.highlight_items()

    def get_accessories(self, obj):
        accessories = obj.accessories.filter(is_active=True).select_related("category")
        return ProductListSerializer(accessories, many=True, context=self.context).data

from decimal import Decimal, ROUND_HALF_UP

from rest_framework import serializers

from payments.models import BankTransferSettings
from siteconfig.models import SiteSettings
from .models import Order, OrderItem, ShippingSettings


class RoundedDecimalField(serializers.DecimalField):
    """Rounds the incoming raw value to `decimal_places` BEFORE running
    DRF's max_digits validation, so JS floating-point noise (e.g.
    195.51000000000002 from JSON.stringify) never triggers a false
    "too many digits" error."""

    def to_internal_value(self, data):
        try:
            data = Decimal(str(data)).quantize(
                Decimal("1." + "0" * self.decimal_places),
                rounding=ROUND_HALF_UP,
            )
        except Exception:
            pass
        return super().to_internal_value(data)


class OrderItemInputSerializer(serializers.Serializer):
    product_name = serializers.CharField(max_length=200)
    variant_label = serializers.CharField(max_length=200, required=False, allow_blank=True)
    unit_price = RoundedDecimalField(max_digits=8, decimal_places=2)
    quantity = serializers.IntegerField(min_value=1)


class OrderItemSerializer(serializers.ModelSerializer):
    line_total = serializers.ReadOnlyField()

    class Meta:
        model = OrderItem
        fields = ["id", "product_name", "variant_label", "unit_price", "quantity", "line_total"]


class OrderCreateSerializer(serializers.Serializer):
    customer_name = serializers.CharField(max_length=150)
    customer_email = serializers.EmailField()
    customer_phone = serializers.CharField(max_length=30, required=False, allow_blank=True)
    shipping_address = serializers.CharField(max_length=255)
    shipping_city = serializers.CharField(max_length=120)
    shipping_postal_code = serializers.CharField(max_length=20)
    notes = serializers.CharField(required=False, allow_blank=True)
    items = OrderItemInputSerializer(many=True)

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError("La commande doit contenir au moins un article.")
        return items

    def create(self, validated_data):
        items_data = validated_data.pop("items")
        subtotal = sum(item["unit_price"] * item["quantity"] for item in items_data)
        shipping_settings = ShippingSettings.load()
        shipping_fee = shipping_settings.compute_shipping_fee(subtotal)
        order = Order.objects.create(
            subtotal=subtotal,
            shipping_fee=shipping_fee,
            total=subtotal + shipping_fee,
            currency=SiteSettings.load().currency,
            **validated_data,
        )
        OrderItem.objects.bulk_create(
            [OrderItem(order=order, **item) for item in items_data]
        )
        return order


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    payment_instructions = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id",
            "reference",
            "customer_name",
            "customer_email",
            "customer_phone",
            "shipping_address",
            "shipping_city",
            "shipping_postal_code",
            "status",
            "status_label",
            "payment_method",
            "subtotal",
            "shipping_fee",
            "total",
            "currency",
            "notes",
            "created_at",
            "paid_at",
            "items",
            "payment_instructions",
        ]
        read_only_fields = fields

    def get_payment_instructions(self, order):
        settings_obj = BankTransferSettings.load()
        return {
            "title": settings_obj.title,
            "instructions": settings_obj.instructions,
            "account_holder": settings_obj.account_holder,
            "iban": settings_obj.iban,
            "bic": settings_obj.bic,
            "bank_name": settings_obj.bank_name,
        }
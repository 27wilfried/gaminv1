from django.conf import settings
from django.http import HttpResponse

from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from payments.models import BankTransferSettings
from payments.qrbill_utils import build_qr_bill_image

from .emails import send_order_confirmation_emails
from .models import Order, ShippingSettings
from .serializers import OrderCreateSerializer, OrderSerializer


class OrderViewSet(mixins.CreateModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = Order.objects.prefetch_related("items")
    lookup_field = "reference"

    def get_serializer_class(self):
        if self.action == "create":
            return OrderCreateSerializer
        return OrderSerializer

    def create(self, request, *args, **kwargs):
        if settings.CONTAINER_DEMO:
            return Response({"detail": "Catalogue de démonstration : commandes désactivées."}, status=status.HTTP_403_FORBIDDEN)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()

        send_order_confirmation_emails(order)

        output = OrderSerializer(order)
        return Response(output.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["get"], url_path="qrbill.png")
    def qrbill_png(self, request, reference=None):
        """Swiss QR-bill for this order as PNG — shown on the storefront order
        confirmation so the customer can scan it without waiting for the
        e-mail. Hidden (404) while the bank settings are incomplete."""
        order = self.get_object()
        bank = BankTransferSettings.load()
        buffer = build_qr_bill_image(bank, order.total, order.reference, order.currency)
        if buffer is None:
            return Response(
                {"detail": "QR-facture indisponible : coordonnées bancaires incomplètes."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return HttpResponse(buffer.getvalue(), content_type="image/png")


class ShippingSettingsView(APIView):
    """Public, read-only view of the free-shipping threshold and flat fee —
    used by the frontend cart to show the shipping cost before checkout."""

    def get(self, request):
        settings_obj = ShippingSettings.load()
        return Response(
            {
                "free_shipping_threshold": settings_obj.free_shipping_threshold,
                "shipping_fee": settings_obj.shipping_fee,
            }
        )

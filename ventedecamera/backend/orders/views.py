from rest_framework import mixins, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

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
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()

        send_order_confirmation_emails(order)

        output = OrderSerializer(order)
        return Response(output.data, status=status.HTTP_201_CREATED)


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

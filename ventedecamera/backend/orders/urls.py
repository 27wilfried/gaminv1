from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import OrderViewSet, ShippingSettingsView

router = DefaultRouter()
router.register("orders", OrderViewSet, basename="order")

urlpatterns = router.urls + [
    path("shipping-settings/", ShippingSettingsView.as_view(), name="shipping-settings"),
]

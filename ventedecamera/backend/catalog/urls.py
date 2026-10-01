from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import CategoryViewSet, ProductViewSet, ReviewViewSet, merchant_feed_view

router = DefaultRouter()
router.register("products", ProductViewSet, basename="product")
router.register("categories", CategoryViewSet, basename="category")
router.register("reviews", ReviewViewSet, basename="review")

urlpatterns = [
    path("merchant-feed.csv", merchant_feed_view, name="merchant-feed"),
] + router.urls

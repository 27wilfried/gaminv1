from django.urls import path

from .views import ContactMessageView, NewsletterSignupView

urlpatterns = [
    path("contact/", ContactMessageView.as_view(), name="contact-message"),
    path("newsletter/", NewsletterSignupView.as_view(), name="newsletter-signup"),
]

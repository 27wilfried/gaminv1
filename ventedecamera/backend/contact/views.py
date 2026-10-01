import logging

from django.conf import settings
from django.core.mail import EmailMessage
from rest_framework import status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import NewsletterSubscriber
from .serializers import ContactMessageSerializer, NewsletterSignupSerializer

logger = logging.getLogger(__name__)


class ContactMessageView(APIView):
    """Public contact form: stores the message and forwards it by e-mail to the shop."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "contact"

    def post(self, request):
        serializer = ContactMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if serializer.validated_data.get("website"):
            # Honeypot filled in: pretend success without storing anything.
            return Response({"ok": True}, status=status.HTTP_201_CREATED)

        message = serializer.save()
        email = EmailMessage(
            subject=f"[Contact] {message.subject or 'Nouveau message'} — {message.name}",
            body=(
                f"Nouveau message reçu via le formulaire de contact.\n\n"
                f"Nom : {message.name}\n"
                f"E-mail : {message.email}\n"
                f"Sujet : {message.subject or '—'}\n\n"
                f"{message.message}\n"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[settings.ADMIN_NOTIFICATION_EMAIL],
            reply_to=[message.email],
        )
        try:
            email.send(fail_silently=False)
        except Exception:
            logger.exception("Failed to forward contact message %s by e-mail", message.pk)
        return Response({"ok": True}, status=status.HTTP_201_CREATED)


class NewsletterSignupView(APIView):
    """Public newsletter sign-up. Always answers the same way, so the endpoint
    can't be used to find out whether an address is already registered."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "newsletter"

    def post(self, request):
        serializer = NewsletterSignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not serializer.validated_data.get("website"):
            email = serializer.validated_data["email"].strip().lower()
            subscriber, created = NewsletterSubscriber.objects.get_or_create(email=email)
            if not created and not subscriber.is_active:
                subscriber.is_active = True
                subscriber.save(update_fields=["is_active"])
        return Response({"ok": True}, status=status.HTTP_201_CREATED)

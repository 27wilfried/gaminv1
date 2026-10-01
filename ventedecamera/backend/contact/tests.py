from django.core import mail
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import ContactMessage, NewsletterSubscriber


@override_settings(ADMIN_NOTIFICATION_EMAIL="admin@example.com")
class ContactApiTests(TestCase):
    def setUp(self):
        cache.clear()  # throttling counters
        self.client = APIClient()

    def test_contact_message_is_stored_and_forwarded(self):
        response = self.client.post(
            "/api/contact/",
            {"name": "Alex", "email": "alex@example.com", "subject": "Objectif", "message": "Bonjour"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].reply_to, ["alex@example.com"])

    def test_contact_requires_message_and_valid_email(self):
        response = self.client.post("/api/contact/", {"name": "Alex", "email": "nope"}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.json())
        self.assertIn("message", response.json())

    def test_honeypot_is_silently_ignored(self):
        response = self.client.post(
            "/api/contact/",
            {"name": "Bot", "email": "bot@example.com", "message": "spam", "website": "http://spam"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 0)
        self.assertEqual(len(mail.outbox), 0)

    def test_newsletter_signup_is_idempotent(self):
        for email in ("Alex@Example.com", "alex@example.com"):
            response = self.client.post("/api/newsletter/", {"email": email}, format="json")
            self.assertEqual(response.status_code, 201)
        self.assertEqual(list(NewsletterSubscriber.objects.values_list("email", flat=True)), ["alex@example.com"])

    def test_newsletter_is_throttled(self):
        for i in range(10):
            self.client.post("/api/newsletter/", {"email": f"a{i}@example.com"}, format="json")
        response = self.client.post("/api/newsletter/", {"email": "late@example.com"}, format="json")
        self.assertEqual(response.status_code, 429)

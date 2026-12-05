from decimal import Decimal
from unittest import mock

from django.core import mail
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from orders.models import Order
from orders.receipts import build_order_receipt_pdf

from .models import SiteSettings


@override_settings(ADMIN_NOTIFICATION_EMAIL="admin@example.com", SHOP_NAME="PLAYER ONE", REVALIDATE_SECRET="", CONTAINER_DEMO=False)
class SiteSettingsTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def _fill(self, **values):
        site = SiteSettings.load()
        for key, value in values.items():
            setattr(site, key, value)
        site.save()
        return site

    def test_api_returns_the_admin_values(self):
        data = self.client.get("/api/site-settings/").json()
        self.assertEqual(data["email"], "")
        self.assertEqual(data["currency"], "CHF")
        self.assertEqual(data["street"], "")

        self._fill(street="Rue du Lac 1", postal_code="1000", city="Lausanne", phone="+41 21 000 00 00")
        data = self.client.get("/api/site-settings/").json()
        self.assertEqual(data["street"], "Rue du Lac 1")
        self.assertEqual(data["phone"], "+41 21 000 00 00")

    def test_public_settings_contract_and_write_protection(self):
        expected = {
            "tagline": "Un autre univers.", "legal_name": "Boutique Test Sàrl",
            "uid": "CHE-123.456.789", "street": "Rue du Test 2", "postal_code": "1200",
            "city": "Genève", "country": "Suisse", "email": "support@example.com",
            "phone": "+41 22 000 00 00", "opening_hours": "Lundi au vendredi, 9 h–18 h", "currency": "EUR",
        }
        self._fill(**expected)
        response = self.client.get("/api/site-settings/")
        self.assertEqual(response.json(), expected)
        self.assertEqual(response["Cache-Control"], "no-store")
        for method in [self.client.post, self.client.put, self.client.patch, self.client.delete]:
            self.assertEqual(method("/api/site-settings/", {"currency": "CHF"}, format="json").status_code, 405)
        self.assertEqual(SiteSettings.load().currency, "EUR")

    def test_settings_admin_respects_permissions(self):
        from django.contrib.admin.sites import AdminSite
        from django.contrib.auth import get_user_model
        from django.test import RequestFactory
        from .admin import SiteSettingsAdmin
        model_admin = SiteSettingsAdmin(SiteSettings, AdminSite())
        request = RequestFactory().get("/admin/siteconfig/sitesettings/")
        request.user = get_user_model().objects.create_user("staff", is_staff=True)
        self.assertFalse(model_admin.has_change_permission(request))
        self.assertFalse(model_admin.has_delete_permission(request))

    def test_singleton(self):
        self._fill(city="Genève")
        SiteSettings().save()
        self.assertEqual(SiteSettings.objects.count(), 1)

    def test_saving_refreshes_the_whole_storefront(self):
        with mock.patch("siteconfig.signals.trigger_frontend_revalidate") as revalidate:
            with self.captureOnCommitCallbacks(execute=True):
                self._fill(phone="+41 21 000 00 00")
        revalidate.assert_called_once_with(scope="all")

    def test_order_keeps_the_currency_and_emails_show_the_admin_details(self):
        self._fill(
            currency="EUR",
            street="Rue du Lac 1",
            postal_code="1000",
            city="Lausanne",
            email="boutique@example.com",
            legal_name="PLAYER ONE Sàrl",
            uid="CHE-000.000.000",
        )
        payload = {
            "customer_name": "Alex Martin",
            "customer_email": "alex@example.com",
            "shipping_address": "Rue du Test 1",
            "shipping_city": "Lausanne",
            "shipping_postal_code": "1000",
            "items": [{"product_name": "Console", "unit_price": 100, "quantity": 1}],
        }
        data = self.client.post("/api/orders/", payload, format="json").json()
        self.assertEqual(data["currency"], "EUR")

        customer = mail.outbox[0]
        self.assertIn("PLAYER ONE Sàrl", customer.subject)
        self.assertIn("EUR", customer.body)
        self.assertNotIn("CHF", customer.body)
        self.assertEqual(customer.reply_to, ["boutique@example.com"])
        html = customer.alternatives[0][0]
        self.assertIn("Rue du Lac 1, 1000 Lausanne, Suisse", html)
        self.assertIn("IDE CHE-000.000.000", html)

        # Switching back to CHF doesn't rewrite past orders.
        self._fill(currency="CHF")
        order = Order.objects.get(reference=data["reference"])
        self.assertEqual(order.currency, "EUR")
        self.assertTrue(build_order_receipt_pdf(order).startswith(b"%PDF"))

    def test_identity_lines_skip_empty_values(self):
        site = self._fill(email="", phone="", street="", postal_code="", city="")
        self.assertEqual(site.identity_lines(), ["PLAYER ONE"])
        site = self._fill(city="Lausanne", phone="+41 21 000 00 00")
        self.assertEqual(site.identity_lines(), ["PLAYER ONE — Lausanne, Suisse — +41 21 000 00 00"])

    def test_merchant_feed_uses_the_currency(self):
        from catalog.merchant_feed import _price_columns

        product = mock.Mock(price=Decimal("10"), compare_at_price=None)
        self.assertEqual(_price_columns(product, "EUR"), ("10.00 EUR", ""))

from decimal import Decimal
from unittest import mock

from django.core import mail
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from payments.models import BankTransferSettings

from .models import Order, ShippingSettings


@override_settings(ADMIN_NOTIFICATION_EMAIL="admin@example.com", SHOP_NAME="Numérique Photo")
class OrderApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        settings_obj = ShippingSettings.load()
        settings_obj.free_shipping_threshold = Decimal("500")
        settings_obj.shipping_fee = Decimal("29")
        settings_obj.save()
        bank = BankTransferSettings.load()
        bank.iban = "CH93 0076 2011 6238 5295 7"
        bank.account_holder = "Numérique Photo"
        bank.save()

    def _payload(self, unit_price):
        return {
            "customer_name": "Alex Martin",
            "customer_email": "alex@example.com",
            "shipping_address": "Rue du Test 1",
            "shipping_city": "Lausanne",
            "shipping_postal_code": "1000",
            "notes": "Sonner deux fois <svp>",
            "items": [{"product_name": "Boîtier", "variant_label": "Noir", "unit_price": unit_price, "quantity": 2}],
        }

    def test_create_order_computes_totals_and_sends_french_emails(self):
        response = self.client.post("/api/orders/", self._payload(100), format="json")
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["subtotal"], "200.00")
        self.assertEqual(data["shipping_fee"], "29.00")
        self.assertEqual(data["total"], "229.00")
        self.assertEqual(data["status_label"], "En attente de paiement")
        self.assertEqual(data["payment_instructions"]["iban"], "CH93 0076 2011 6238 5295 7")

        self.assertEqual(len(mail.outbox), 2)
        customer, admin = mail.outbox
        self.assertIn("Confirmation de votre commande", customer.subject)
        self.assertIn("Numérique Photo", customer.subject)
        self.assertEqual(customer.attachments[-1][2], "application/pdf")
        self.assertIn("Nouvelle commande", admin.subject)
        self.assertEqual(admin.to, ["admin@example.com"])

    def test_free_shipping_above_threshold(self):
        data = self.client.post("/api/orders/", self._payload(300), format="json").json()
        self.assertEqual(data["shipping_fee"], "0.00")

    def test_empty_order_is_rejected_in_french(self):
        payload = self._payload(10)
        payload["items"] = []
        response = self.client.post("/api/orders/", payload, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("au moins un article", str(response.json()))
        self.assertEqual(Order.objects.count(), 0)

    def test_shipping_settings_endpoint(self):
        data = self.client.get("/api/shipping-settings/").json()
        self.assertEqual(float(data["free_shipping_threshold"]), 500.0)
        self.assertEqual(float(data["shipping_fee"]), 29.0)


class ShippingSettingsRevalidateTests(TestCase):
    def test_saving_shipping_settings_refreshes_the_whole_site(self):
        # The fee is shown on /livraison, every product page and the cart.
        settings_obj = ShippingSettings.load()
        settings_obj.shipping_fee = Decimal("19.00")
        with mock.patch("orders.signals.trigger_frontend_revalidate") as revalidate:
            with self.captureOnCommitCallbacks(execute=True):
                settings_obj.save()
        revalidate.assert_called_once_with(scope="all")

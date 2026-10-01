from django.contrib import admin
from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.urls import reverse


@override_settings(REVALIDATE_SECRET="")
class AdminSmokeTests(TestCase):
    """Every registered admin page (list + add form) still renders."""

    def setUp(self):
        user = get_user_model().objects.create_superuser("admin-test", "admin@example.com", "x")
        self.client.force_login(user)

    def test_admin_index(self):
        response = self.client.get(reverse("admin:index"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Numérique Photo")

    def test_every_model_changelist_and_add_form(self):
        for model, model_admin in admin.site._registry.items():
            info = (model._meta.app_label, model._meta.model_name)
            with self.subTest(model=info):
                self.assertEqual(self.client.get(reverse("admin:%s_%s_changelist" % info)).status_code, 200)
                if model_admin.has_add_permission(self._request()):
                    self.assertEqual(self.client.get(reverse("admin:%s_%s_add" % info)).status_code, 200)

    def test_merchant_feed_export(self):
        response = self.client.get(reverse("admin:catalog_product_export_merchant_center"))
        self.assertEqual(response.status_code, 200)
        self.assertIn("sale_price", response.content.decode("utf-8"))

    def _request(self):
        from django.test import RequestFactory

        request = RequestFactory().get("/")
        request.user = get_user_model().objects.get(username="admin-test")
        return request

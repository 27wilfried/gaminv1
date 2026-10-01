import io
from decimal import Decimal

from django.core.management import call_command
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .merchant_feed import build_merchant_center_rows
from .models import Category, FaqItem, Product, Review


@override_settings(REVALIDATE_SECRET="")
class CatalogApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.cameras = Category.objects.create(name="Appareils photo", slug="appareils-photo", sort_order=1)
        self.hidden = Category.objects.create(name="Ancienne", slug="ancienne", is_active=False)
        self.product = Product.objects.create(
            slug="boitier-test",
            name="Boîtier test",
            brand="Marque",
            category=self.cameras,
            price=Decimal("1299.00"),
            compare_at_price=Decimal("1499.00"),
        )
        Product.objects.create(
            slug="inactif", name="Inactif", category=self.cameras, price=Decimal("10"), is_active=False
        )

    def test_categories_hide_inactive_and_count_active_products(self):
        data = self.client.get("/api/categories/").json()["results"]
        self.assertEqual([c["slug"] for c in data], ["appareils-photo"])
        self.assertEqual(data[0]["product_count"], 1)
        self.assertIn("description", data[0])
        self.assertIn("image", data[0])

    def test_product_list_exposes_new_fields_and_keeps_old_ones(self):
        item = self.client.get("/api/products/").json()["results"][0]
        for field in ("brand", "compare_at_price", "category_slug", "created_at",
                      "format_label", "humidity", "unit", "stock", "has_configurator"):
            self.assertIn(field, item)
        self.assertEqual(item["compare_at_price"], "1499.00")
        self.assertEqual(item["category_slug"], "appareils-photo")

    def test_product_detail_only_shows_published_faq(self):
        FaqItem.objects.create(question="Visible ?", answer="Oui")
        FaqItem.objects.create(question="Masquée ?", answer="Non", is_published=False)
        detail = self.client.get("/api/products/boitier-test/").json()
        self.assertEqual([f["question"] for f in detail["faq_items"]], ["Visible ?"])

    def test_search_matches_brand(self):
        results = self.client.get("/api/products/?search=Marque").json()["results"]
        self.assertEqual(len(results), 1)

    @override_settings(SITE_URL="https://numeriquephoto.ch", SHOP_NAME="Numérique Photo")
    def test_merchant_feed_uses_photo_taxonomy_and_sale_price(self):
        row = build_merchant_center_rows([self.product])[0]
        self.assertEqual(row["link"], "https://numeriquephoto.ch/produit/boitier-test")
        self.assertEqual(row["google_product_category"], "141")
        self.assertEqual(row["brand"], "Marque")
        self.assertEqual(row["price"], "1499.00 CHF")
        self.assertEqual(row["sale_price"], "1299.00 CHF")


@override_settings(REVALIDATE_SECRET="")
class SetupNumeriquePhotoCommandTests(TestCase):
    def test_hides_legacy_catalog_without_deleting_it(self):
        wood = Category.objects.create(name="Scheite", slug="scheite")
        log = Product.objects.create(slug="brennholz", name="Brennholz", category=wood, price=Decimal("6.40"))
        Review.objects.create(author_name="Markus D.", rating=5, text="…")
        FaqItem.objects.create(question="Wie lagere ich das Holz nach Erhalt richtig?", answer="…")

        call_command("setup_numerique_photo", stdout=io.StringIO())

        log.refresh_from_db()
        wood.refresh_from_db()
        self.assertFalse(log.is_active)
        self.assertFalse(wood.is_active)
        self.assertFalse(Review.objects.get().is_published)
        self.assertFalse(FaqItem.objects.get(question__startswith="Wie lagere").is_published)
        self.assertEqual(list(Category.objects.filter(is_active=True).values_list("slug", flat=True)),
                         ["appareils-photo", "accessoires"])
        self.assertEqual(FaqItem.objects.filter(is_published=True).count(), 3)
        # Nothing deleted.
        self.assertEqual(Product.objects.count(), 1)
        self.assertEqual(Review.objects.count(), 1)


@override_settings(REVALIDATE_SECRET="")
class TwoCategoriesAndProductFormTests(TestCase):
    """Client request: Appareils photo (by brand) + Accessoires, simple product
    form with GTIN/MPN/SKU codes and compatible accessories."""

    def setUp(self):
        from django.contrib.auth.models import User

        call_command("setup_numerique_photo", stdout=io.StringIO())
        self.cameras = Category.objects.get(slug="appareils-photo")
        self.accessories = Category.objects.get(slug="accessoires")
        self.admin = User.objects.create_superuser("qa-admin", "qa@example.com", "pass-qa-123")

    def test_migration_hides_the_other_categories_without_deleting_them(self):
        import importlib

        from django.apps import apps

        for order, slug in enumerate(["objectifs", "eclairage", "video"], start=3):
            Category.objects.create(name=slug.title(), slug=slug, sort_order=order)
        Category.objects.filter(slug="accessoires").update(sort_order=9)
        importlib.import_module("catalog.migrations.0012_deux_categories").two_categories(apps, None)

        slugs = [c["slug"] for c in APIClient().get("/api/categories/").json()["results"]]
        self.assertEqual(slugs, ["appareils-photo", "accessoires"])
        self.assertEqual(Category.objects.filter(slug__in=["objectifs", "eclairage", "video"], is_active=False).count(), 3)

    def test_gtin_validation(self):
        from django.core.exceptions import ValidationError

        from .models import validate_gtin

        for good in ("4548736132696", "012345678905", "96385074"):
            validate_gtin(good)
        for bad in ("4548736132697", "12345", "45487361326AB"):
            with self.assertRaises(ValidationError):
                validate_gtin(bad)

    def test_only_name_category_and_price_are_required_and_slug_is_generated(self):
        product = Product(name="Boîtier essai", category=self.cameras, price=Decimal("10"))
        product.full_clean(exclude=["slug"])  # no brand, no codes: still valid
        product.save()
        twin = Product.objects.create(name="Boîtier essai", category=self.cameras, brand="Sony", price=Decimal("1"))
        self.assertEqual((product.slug, twin.slug), ("boitier-essai", "boitier-essai-2"))

    def test_admin_add_form_with_codes_and_accessories(self):
        strap = Product.objects.create(name="Courroie essai", category=self.accessories, price=Decimal("20"))
        self.client.force_login(self.admin)
        page = self.client.get("/admin/catalog/product/add/")
        self.assertContains(page, 'name="gtin"')
        self.assertNotContains(page, 'name="slug"')
        self.assertNotContains(page, 'name="pricing_mode"')
        data = {
            "name": "Appareil essai", "category": self.cameras.pk, "brand": "Nikon", "price": "999.00",
            "stock": "in_stock", "is_active": "on", "condition": "new", "gtin": "4 548736 132696", "mpn": "REF-1", "sku": "NP-1",
            "accessories": [strap.pk],
            "gallery_images-TOTAL_FORMS": "0", "gallery_images-INITIAL_FORMS": "0",
            "variants-TOTAL_FORMS": "0", "variants-INITIAL_FORMS": "0",
        }
        response = self.client.post("/admin/catalog/product/add/", data)
        self.assertEqual(response.status_code, 302, response.content.decode()[:3000])
        camera = Product.objects.get(name="Appareil essai")
        self.assertEqual((camera.slug, camera.gtin), ("appareil-essai", "4548736132696"))

        detail = APIClient().get(f"/api/products/{camera.slug}/").json()
        self.assertEqual([a["slug"] for a in detail["accessories"]], ["courroie-essai"])
        self.assertEqual((detail["gtin"], detail["mpn"], detail["sku"]), ("4548736132696", "REF-1", "NP-1"))
        row = next(r for r in build_merchant_center_rows([camera]))
        self.assertEqual((row["gtin"], row["identifier_exists"]), ("4548736132696", "yes"))

        # A camera can't be picked as an accessory.
        data.update(name="Autre appareil", gtin="", accessories=[camera.pk])
        response = self.client.post("/admin/catalog/product/add/", data)
        self.assertEqual(response.status_code, 200)
        self.assertFalse(Product.objects.filter(name="Autre appareil").exists())

    def test_api_responses_are_not_kept_by_the_edge_cache(self):
        response = APIClient().get("/api/categories/")
        self.assertIn("no-cache", response["Cache-Control"])
        self.assertIn("private", response["Cache-Control"])


@override_settings(REVALIDATE_SECRET="", MERCHANT_FEED_SECRET="cle-de-test-flux-google-1234567890")
class MerchantFeedViewTests(TestCase):
    URL = "/api/merchant-feed.csv"

    def setUp(self):
        cameras = Category.objects.create(name="Appareils photo", slug="appareils-photo")
        Product.objects.create(
            name="Appareil flux", category=cameras, brand="Sony", price=Decimal("1999.00"),
            compare_at_price=Decimal("2199.00"), gtin="4548736132696", mpn="REF-FLUX",
        )
        Product.objects.create(name="Produit masqué", category=cameras, price=Decimal("5"), is_active=False)

    def test_refused_without_the_right_key(self):
        for url in (self.URL, f"{self.URL}?key=", f"{self.URL}?key=mauvaise"):
            self.assertEqual(self.client.get(url).status_code, 403, url)

    @override_settings(MERCHANT_FEED_SECRET="")
    def test_disabled_when_no_key_is_configured(self):
        self.assertEqual(self.client.get(f"{self.URL}?key=").status_code, 403)

    def test_csv_with_the_key(self):
        response = self.client.get(f"{self.URL}?key=cle-de-test-flux-google-1234567890")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response["Content-Type"].startswith("text/csv"))
        self.assertIn("no-cache", response["Cache-Control"])
        text = response.content.decode("utf-8-sig")
        lines = text.strip().splitlines()
        self.assertTrue(lines[0].startswith("id,title,description,link,image_link,availability,price,sale_price"))
        self.assertEqual(len(lines), 2)  # header + the active product only
        self.assertIn("appareil-flux", lines[1])
        self.assertIn("/produit/appareil-flux", lines[1])
        self.assertIn("2199.00 CHF", lines[1])
        self.assertIn("1999.00 CHF", lines[1])
        self.assertIn("4548736132696", lines[1])
        self.assertIn(",141,yes,", lines[1])

    def test_google_merchant_sheet_fields(self):
        import csv

        product = Product.objects.get(slug="appareil-flux")
        product.sku, product.condition, product.color = "NP-A7", "refurbished", "Noir"
        product.weight_grams, product.length_cm, product.width_cm, product.height_cm = 658, Decimal("13.1"), Decimal("9.6"), Decimal("7.9")
        product.device_type, product.resolution, product.sensor_size = "Hybride", "33 Mpx", "Plein format"
        product.connectivity, product.warranty = "Wi-Fi, Bluetooth", "2 ans"
        product.save()
        text = self.client.get(f"{self.URL}?key=cle-de-test-flux-google-1234567890").content.decode("utf-8-sig")
        header, row = list(csv.reader(text.splitlines()))
        cell = dict(zip(header, row))  # repeated product_detail columns: checked below
        self.assertEqual(cell["id"], "NP-A7")
        self.assertEqual(cell["condition"], "refurbished")
        self.assertEqual(cell["color"], "Noir")
        self.assertEqual((cell["product_weight"], cell["shipping_weight"]), ("658 g", "658 g"))
        self.assertEqual((cell["product_length"], cell["product_width"], cell["product_height"]), ("13.1 cm", "9.6 cm", "7.9 cm"))
        self.assertEqual(cell["product_type"], "Appareils photo > Hybride")
        details = [v for h, v in zip(header, row) if h == "product_detail"]
        self.assertEqual(details, [
            "Caractéristiques:Type d'appareil:Hybride",
            "Caractéristiques:Résolution:33 Mpx",
            "Caractéristiques:Taille du capteur:Plein format",
            "Caractéristiques:Connectivité:Wi-Fi / Bluetooth",
            "Garantie:Durée de garantie:2 ans",
        ])
        detail = APIClient().get("/api/products/appareil-flux/").json()
        self.assertEqual((detail["weight_grams"], detail["length_cm"], detail["warranty"]), (658, "13.1", "2 ans"))


class NoBankTransferWordingTests(TestCase):
    def test_payment_faq_is_made_neutral_only_when_unchanged(self):
        import importlib

        from django.apps import apps

        migration = importlib.import_module("catalog.migrations.0013_faq_paiement_neutre")
        original = FaqItem.objects.create(question=migration.QUESTION, answer=migration.OLD)
        edited = FaqItem.objects.create(question=migration.QUESTION, answer="Texte réécrit dans l'admin.")
        migration.neutral(apps, None)
        original.refresh_from_db()
        edited.refresh_from_db()
        self.assertEqual(original.answer, migration.NEW)
        self.assertNotIn("virement", original.answer)
        self.assertEqual(edited.answer, "Texte réécrit dans l'admin.")


@override_settings(REVALIDATE_SECRET="")
class ImporterProduitsCommandTests(TestCase):
    def setUp(self):
        import json
        import tempfile
        import zipfile
        from pathlib import Path

        self.media = tempfile.mkdtemp()
        Category.objects.create(name="Appareils photo", slug="appareils-photo")
        self.zip_path = Path(self.media) / "import-produits.zip"
        product = {
            "name": "Boîtier essai import", "category": "appareils-photo", "brand": "Canon", "price": "765.95",
            "compare_at_price": None, "stock": "in_stock", "description": "Une phrase.", "long_description": "P1\nP2",
            "highlights": "A\nB", "condition": "new", "gtin": "", "sku": "", "mpn": "", "weight_grams": 485,
            "length_cm": "13.3", "width_cm": "7.0", "height_cm": "8.5", "color": "", "device_type": "Hybride",
            "resolution": "26,2 Mpx", "sensor_size": "Plein format", "connectivity": "Wi-Fi, Bluetooth, NFC",
            "warranty": "2 ans minimum", "images": ["images/essai-01.webp", "images/essai-02.webp"],
        }
        with zipfile.ZipFile(self.zip_path, "w") as archive:
            archive.writestr("produits.json", json.dumps([product]))
            archive.writestr("images/essai-01.webp", b"img1")
            archive.writestr("images/essai-02.webp", b"img2")

    def run_import(self, *args):
        out = io.StringIO()
        with self.settings(MEDIA_ROOT=self.media):
            call_command("importer_produits", str(self.zip_path), *args, stdout=out)
        return out.getvalue()

    def test_dry_run_saves_nothing(self):
        self.assertIn("1 à créer", self.run_import("--essai"))
        self.assertEqual(Product.objects.count(), 0)

    def test_import_creates_product_with_photos_once(self):
        self.run_import()
        product = Product.objects.get()
        self.assertEqual((product.slug, product.price, product.weight_grams, str(product.length_cm)), ("boitier-essai-import", Decimal("765.95"), 485, "13.3"))
        self.assertTrue(product.image.name.startswith("products/essai-01"))
        self.assertEqual(product.gallery_images.count(), 1)
        self.assertIn("1 déjà présent", self.run_import())
        self.assertEqual(Product.objects.count(), 1)

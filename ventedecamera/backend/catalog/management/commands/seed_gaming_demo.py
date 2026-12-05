"""Replace the local legacy photo catalogue with an idempotent gaming demo."""
import shutil
import sqlite3
from datetime import datetime
from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction
from django.test.utils import override_settings
from catalog.models import Category, Product

class Command(BaseCommand):
    help = "Back up the local SQLite database and install six demo consoles (no real orders)."

    def handle(self, *args, **options):
        database = Path(connection.settings_dict["NAME"]).resolve()
        expected = (settings.BASE_DIR / "db.sqlite3").resolve()
        if connection.vendor != "sqlite" or database != expected or not settings.DEBUG:
            raise CommandError("This seed only runs against the local development db.sqlite3 with DEBUG enabled.")
        backups = settings.BASE_DIR / "backups"
        backups.mkdir(exist_ok=True)
        (backups / ".gitignore").write_text("*\n!.gitignore\n", encoding="utf-8")
        backup = backups / ("before-gaming-demo-" + datetime.now().strftime("%Y%m%d-%H%M%S-%f") + ".sqlite3")
        with sqlite3.connect(database) as source, sqlite3.connect(backup) as destination:
            source.backup(destination)
        self.stdout.write("Database backup: " + str(backup))
        source_images = settings.BASE_DIR.parent / "frontend/public/images/gaming"
        target = settings.MEDIA_ROOT / "demo-gaming"
        target.mkdir(parents=True, exist_ok=True)
        for filename in ["playstation.jpg", "xbox.jpg", "nintendo.jpg"]:
            if not (source_images / filename).is_file():
                raise CommandError("Missing licensed illustration: " + filename)
            shutil.copy2(source_images / filename, target / filename)
        rows = [
            ("playstation", "PlayStation 5 · Standard-Edition", "Konsole + Controller", "499", "new", "in_stock", "playstation.jpg", "Sony"),
            ("xbox", "Xbox Series X", "Konsole + Controller", "479", "new", "in_stock", "xbox.jpg", "Microsoft"),
            ("nintendo", "Nintendo Switch · Neon", "Hybrid-Konsole", "279", "new", "in_stock", "nintendo.jpg", "Nintendo"),
            ("playstation", "PlayStation 5 · Refurbished", "Konsole + Controller", "379", "refurbished", "low_stock", "playstation.jpg", "Sony"),
            ("xbox", "Xbox Series X · Refurbished", "Konsole + Controller", "359", "refurbished", "in_stock", "xbox.jpg", "Microsoft"),
            ("nintendo", "Nintendo Switch · Refurbished", "Hybrid-Konsole", "219", "refurbished", "in_stock", "nintendo.jpg", "Nintendo"),
        ]
        # Google-Merchant-required product identifiers per brand: (GTIN/EAN, manufacturer part number).
        # PlayStation carries none: the real EAN 711719021247 / MPN 1000049741 belong to the
        # imported "sony-playstation-5-slim-disc-edition-e-chassis" product, and Google flags
        # a GTIN used twice in one feed.
        codes = {
            "playstation": ("", ""),
            "xbox": ("889842651034", "RRF-00001"),
            "nintendo": ("045496882136", "HAD-S-KA-AA"),
        }
        with override_settings(REVALIDATE_SECRET=""), transaction.atomic():
            # Preserve old catalogue and all orders; archive the former demo from public views.
            Product.objects.filter(sku__startswith="DEMO-CT-").update(is_active=False)
            Category.objects.filter(slug__startswith="conteneurs-").update(is_active=False)
            categories = {}
            for i, (key, name, image) in enumerate([("playstation", "PlayStation", "playstation.jpg"), ("xbox", "Xbox", "xbox.jpg"), ("nintendo", "Nintendo", "nintendo.jpg")]):
                categories[key], _ = Category.objects.update_or_create(slug=key, defaults={"name": name, "description": "Entdecke das Universum von " + name + ". Demo-Katalog: Preise und Verfügbarkeiten sind fiktiv, Bilder zur Illustration.", "image": "demo-gaming/" + image, "sort_order": i, "is_active": True})
            for index, (key, name, version, price, condition, stock, image, brand) in enumerate(rows, 1):
                gtin, mpn = codes[key]
                Product.objects.update_or_create(slug="demo-console-" + str(index), defaults={"name": name, "sku": "DEMO-GAME-" + str(index), "gtin": gtin, "mpn": mpn, "category": categories[key], "format_label": version, "price": price, "condition": condition, "stock": stock, "pricing_mode": "simple", "brand": brand, "image": "demo-gaming/" + image, "is_active": True, "unit": "", "badge": "", "device_type": "Spielkonsole", "description": "Erlebe deine Lieblingswelten mit " + name + ". Wähle deine Konsole, prüfe den Zustand und bereite deine nächste Session vor. Produkt, Preis und Lagerbestand sind fiktive Demo-Angaben; echtes Bild zur Illustration.", "long_description": "Eine Konsole für Spielspass allein oder mit Freunden.\nDiese Produktseite ist eine Demo des Bestellprozesses. Inhalt des Pakets, Details und Kompatibilität sind erst in einem echten Angebot verbindlich.\nIllustrationsbild von Pexels, ohne geschäftliche Verbindung zur Marke. Es werden keine echten Bestellungen angenommen.", "highlights": "Plattform: " + categories[key].name + "\nDemo-Version: " + version + "\nZustand vor dem Kauf angegeben", "delivery_estimate": "Lieferung in 2–4 Werktagen · Demo-Angabe", "warranty": "24 Monate Garantie"})
        (settings.BASE_DIR / ".container-demo").write_text("Gaming preview. Orders disabled.\n", encoding="utf-8")
        self.stdout.write(self.style.SUCCESS("Six demo consoles ready; previous demo archived; orders preserved."))

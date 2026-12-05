"""Replace the local legacy photo catalogue with an idempotent container demo."""
import shutil
import sqlite3
from datetime import datetime
from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction
from catalog.models import Category, Product

class Command(BaseCommand):
    help = "Back up the local SQLite database and install six demo containers (no real orders)."

    def handle(self, *args, **options):
        database = Path(connection.settings_dict["NAME"]).resolve()
        expected = (settings.BASE_DIR / "db.sqlite3").resolve()
        if connection.vendor != "sqlite" or database != expected or not settings.DEBUG:
            raise CommandError("This seed only runs against the local development db.sqlite3 with DEBUG enabled.")
        backups = settings.BASE_DIR / "backups"
        backups.mkdir(exist_ok=True)
        (backups / ".gitignore").write_text("*\n!.gitignore\n", encoding="utf-8")
        backup = backups / ("before-container-demo-" + datetime.now().strftime("%Y%m%d-%H%M%S-%f") + ".sqlite3")
        with sqlite3.connect(database) as source, sqlite3.connect(backup) as destination:
            source.backup(destination)
        self.stdout.write("Database backup: " + str(backup))
        source_images = settings.BASE_DIR.parent / "frontend/public/images/containers"
        target = settings.MEDIA_ROOT / "demo-containers"
        target.mkdir(parents=True, exist_ok=True)
        for filename in ["stack.jpg", "transport.jpg", "living.jpg", "port-aerial.jpg"]:
            if not (source_images / filename).is_file():
                raise CommandError("Missing licensed illustration: " + filename)
            shutil.copy2(source_images / filename, target / filename)
        rows = [
            ("stockage", "Conteneur de stockage 10 pieds", "10 pieds", "1890", "used", "in_stock", 299.1, 243.8, 259.1, "stack.jpg"),
            ("stockage", "Conteneur de stockage 20 pieds", "20 pieds", "2490", "used", "in_stock", 605.8, 243.8, 259.1, "port-aerial.jpg"),
            ("transport", "Conteneur maritime 20 pieds", "20 pieds", "3890", "new", "in_stock", 605.8, 243.8, 259.1, "transport.jpg"),
            ("transport", "Conteneur maritime 40 pieds", "40 pieds", "4290", "used", "low_stock", 1219.2, 243.8, 259.1, "transport.jpg"),
            ("transport", "Conteneur 40 pieds High Cube", "40 pieds HC", "5690", "new", "in_stock", 1219.2, 243.8, 289.6, "stack.jpg"),
            ("amenages", "Conteneur aménagé studio 20 pieds", "20 pieds", "18900", "new", "preorder", 605.8, 243.8, 259.1, "living.jpg"),
        ]
        with transaction.atomic():
            legacy = ["appareils-photo", "objectifs", "eclairage", "video", "accessoires"]
            removed, _ = Product.objects.filter(category__slug__in=legacy).delete()
            Category.objects.filter(slug__in=legacy).delete()
            categories = {}
            for i, (key, name, image) in enumerate([("stockage", "Conteneurs de stockage", "stack.jpg"), ("transport", "Conteneurs maritimes", "transport.jpg"), ("amenages", "Conteneurs aménagés", "living.jpg")]):
                categories[key], _ = Category.objects.update_or_create(slug="conteneurs-" + key, defaults={"name": name, "description": "Catégorie de démonstration : produits, prix et disponibilités fictifs. Photos d’illustration sous licence Pexels.", "image": "demo-containers/" + image, "sort_order": i, "is_active": True})
            for index, (key, name, size, price, condition, stock, length, width, height, image) in enumerate(rows, 1):
                slug = "demo-conteneur-" + str(index)
                Product.objects.update_or_create(slug=slug, defaults={"name": name, "sku": "DEMO-CT-" + str(index), "category": categories[key], "format_label": size, "price": price, "condition": condition, "stock": stock, "length_cm": length, "width_cm": width, "height_cm": height, "pricing_mode": "simple", "brand": "", "image": "demo-containers/" + image, "image_url": "", "is_active": True, "unit": "", "badge": "", "description": "Produit fictif pour l’aperçu de la boutique. Prix, état et disponibilité de démonstration. La photographie illustre un conteneur et ne représente pas un article réellement vendu.", "long_description": "Catalogue de démonstration, sans vente réelle.\nTransport et déchargement à étudier séparément.\nLes dimensions indiquées sont des valeurs extérieures illustratives à confirmer pour un produit réel.", "highlights": "Format : " + size + "\nDimensions extérieures de démonstration\nPhotographie réelle d’illustration sous licence Pexels", "delivery_estimate": "Transport sur demande · démonstration", "warranty": ""})
            self.stdout.write("Legacy catalogue records removed: " + str(removed))
        (settings.BASE_DIR / ".container-demo").write_text("Local container demo. Orders disabled. Remove after replacing the demo catalogue.\n", encoding="utf-8")
        self.stdout.write(self.style.SUCCESS("Six demo containers ready. Orders are disabled by .container-demo."))

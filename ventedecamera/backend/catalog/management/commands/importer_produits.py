"""Crée les produits du zip préparé par scripts/extraire_produits.py.

    python manage.py importer_produits ~/import-produits.zip --essai   # vérifie, n'enregistre rien
    python manage.py importer_produits ~/import-produits.zip

Un produit déjà présent (même nom) est ignoré : jamais de doublon, jamais de
modification d'un produit existant. Les photos du zip vont dans media/.
"""
import json
import zipfile
from decimal import Decimal
from pathlib import PurePosixPath

from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils.text import slugify

from catalog.models import Category, Product, ProductImage

FIELDS = [
    "name", "brand", "price", "compare_at_price", "stock", "description", "long_description", "highlights",
    "condition", "gtin", "sku", "mpn", "weight_grams", "length_cm", "width_cm", "height_cm", "color",
    "device_type", "resolution", "sensor_size", "connectivity", "warranty",
]
DECIMALS = {"price", "compare_at_price", "length_cm", "width_cm", "height_cm"}


class Command(BaseCommand):
    help = "Importe les produits du zip préparé par scripts/extraire_produits.py (sans doublon)."

    def add_arguments(self, parser):
        parser.add_argument("fichier", help="Chemin de import-produits.zip")
        parser.add_argument("--essai", action="store_true", help="Vérifie tout sans rien enregistrer.")

    def handle(self, *args, fichier, essai=False, **options):
        try:
            archive = zipfile.ZipFile(fichier)
            products = json.loads(archive.read("produits.json"))
        except (OSError, KeyError, zipfile.BadZipFile, json.JSONDecodeError) as error:
            raise CommandError(f"Zip illisible ({error}) : utilisez celui créé par scripts/extraire_produits.py.")

        created = skipped = failed = 0
        for data in products:
            name = data.get("name", "").strip()
            try:
                if Product.objects.filter(slug=slugify(name)[:150]).exists() or Product.objects.filter(name=name).exists():
                    skipped += 1
                    self.stdout.write(f"  déjà présent, ignoré : {name}")
                    continue
                product = self._build(data)
                photos = [archive.read(path) for path in data.get("images", [])]
                if not essai:
                    self._save(product, data.get("images", []), photos)
                created += 1
                prefix = "serait créé" if essai else "créé"
                self.stdout.write(self.style.SUCCESS(f"  {prefix} : {name} ({product.price}, {len(photos)} photos)"))
            except (ValidationError, Category.DoesNotExist, KeyError, ValueError) as error:
                failed += 1
                self.stdout.write(self.style.ERROR(f"  ECHEC {name or '(sans nom)'} : {error}"))

        verb = "à créer" if essai else "créé(s)"
        self.stdout.write(f"\n{created} {verb}, {skipped} déjà présent(s), {failed} en échec.")
        if essai:
            self.stdout.write(self.style.WARNING("--essai : rien n'a été enregistré."))

    def _build(self, data):
        values = {field: data.get(field) for field in FIELDS if data.get(field) not in (None, "")}
        for field in DECIMALS.intersection(values):
            values[field] = Decimal(str(values[field]))
        category = Category.objects.get(slug=data.get("category") or "accessoires")
        product = Product(category=category, **values)
        product.full_clean(exclude=["slug"])
        return product

    @transaction.atomic
    def _save(self, product, paths, photos):
        product.save()
        for position, (path, content) in enumerate(zip(paths, photos)):
            filename = PurePosixPath(path).name
            if position == 0:
                product.image.save(filename, ContentFile(content), save=True)
            else:
                ProductImage(product=product, sort_order=position).image.save(filename, ContentFile(content), save=True)

# Crée sur le serveur les produits de ~/import-produits.zip (préparé par
# scripts/extraire_produits.py). Copié dans deploy/import-produits.py.
#
#   cd ~/public_html/api && source ~/virtualenv/public_html/api/3.11/bin/activate
#   ESSAI=1 python manage.py shell < ~/import-produits.py    # vérifie, n'enregistre rien
#   python manage.py shell < ~/import-produits.py
#   ZIP=~/import-drones.zip python manage.py shell < ~/import-produits.py   # un autre zip
#
# Un produit déjà présent (même nom) est ignoré : jamais de doublon, jamais de
# modification. Un champ que le backend en ligne ne connaît pas encore est laissé
# de côté (et signalé), le produit est créé quand même.
import json
import os
import zipfile
from decimal import Decimal
from pathlib import PurePosixPath

from django.core.exceptions import FieldDoesNotExist, ValidationError
from django.core.files.base import ContentFile
from django.db import transaction
from django.utils.text import slugify

from catalog.models import Category, Product, ProductImage

ZIP = os.path.expanduser(os.environ.get("ZIP") or "~/import-produits.zip")
ESSAI = bool(os.environ.get("ESSAI"))
DECIMALES = {"price", "compare_at_price", "length_cm", "width_cm", "height_cm"}
IGNORES = {"source", "category", "images"}


def champ_existe(nom):
    try:
        Product._meta.get_field(nom)
        return True
    except FieldDoesNotExist:
        return False


if not os.path.isfile(ZIP):
    raise SystemExit(f"ERREUR : {ZIP} introuvable. Chargez {os.path.basename(ZIP)} dans votre dossier personnel.")
archive = zipfile.ZipFile(ZIP)
produits = json.loads(archive.read("produits.json"))
crees, deja, echecs, absents = 0, 0, 0, set()

for donnees in produits:
    nom = donnees["name"].strip()
    slug = slugify(nom)[:150]
    if Product.objects.filter(slug=slug).exists() or Product.objects.filter(name=nom).exists():
        deja += 1
        print(f"  déjà présent, ignoré : {nom}")
        continue
    categorie = Category.objects.filter(slug=donnees["category"]).first()
    if categorie is None:
        echecs += 1
        print(f"  ECHEC {nom} : catégorie « {donnees['category']} » introuvable")
        continue
    valeurs = {}
    for champ, valeur in donnees.items():
        if champ in IGNORES or valeur in (None, ""):
            continue
        if not champ_existe(champ):
            absents.add(champ)
            continue
        valeurs[champ] = Decimal(str(valeur)) if champ in DECIMALES else valeur
    try:
        produit = Product(category=categorie, slug=slug, **valeurs)
        produit.full_clean()
        photos = [(PurePosixPath(chemin).name, archive.read(chemin)) for chemin in donnees.get("images", [])]
        if not ESSAI:
            with transaction.atomic():
                produit.save()
                for position, (fichier, contenu) in enumerate(photos):
                    if position == 0:
                        produit.image.save(fichier, ContentFile(contenu), save=True)
                    else:
                        ProductImage(product=produit, sort_order=position).image.save(fichier, ContentFile(contenu), save=True)
        crees += 1
        print(f"  {'serait créé' if ESSAI else 'créé'} : {nom} ({produit.price} CHF, {len(photos)} photos)")
    except (ValidationError, ValueError, KeyError) as erreur:
        echecs += 1
        print(f"  ECHEC {nom} : {erreur}")

print(f"\n{crees} {'à créer' if ESSAI else 'créé(s)'}, {deja} déjà présent(s), {echecs} en échec.")
if absents:
    print("Champs laissés de côté (installez le dernier backend pour les avoir) : " + ", ".join(sorted(absents)))
if ESSAI:
    print("ESSAI : rien n'a été enregistré.")

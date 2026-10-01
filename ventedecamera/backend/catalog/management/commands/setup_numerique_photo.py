"""Bascule le catalogue de l'ancien site « Kaminholz Direkt » (bois de chauffage)
vers Numérique Photo, sans rien supprimer :

- crée les catégories photo (si elles n'existent pas déjà) ;
- MASQUE (is_active=False) les catégories et produits bois ;
- DÉPUBLIE les avis et la FAQ générés par seed_catalog pour l'ancien site ;
- crée la FAQ Numérique Photo ;
- traduit les réglages du virement bancaire s'ils ont encore le texte allemand d'origine.

Tout est réversible depuis l'admin (cases « is active » / « is published »).
Les commandes, clients et réglages de livraison ne sont pas touchés.

Usage :  python manage.py setup_numerique_photo [--dry-run]
"""

from django.core.management.base import BaseCommand
from django.db import transaction

from catalog.models import Category, FaqItem, Product, Review
from payments.models import BankTransferSettings

from .seed_catalog import DEFAULT_FAQ as LEGACY_FAQ
from .seed_catalog import SHOP_REVIEWS as LEGACY_REVIEWS

LEGACY_CATEGORY_SLUGS = ["scheite", "pellets", "anzuender"]

# Les deux catégories demandées par le client (objectifs, éclairage et vidéo
# ont été retirés : voir la migration catalog/0012_deux_categories).
PHOTO_CATEGORIES = [
    (
        "appareils-photo",
        "Appareils photo",
        "Hybrides, reflex et compacts experts : des boîtiers choisis pour leur qualité d'image, "
        "leur ergonomie et leur fiabilité.",
    ),
    (
        "accessoires",
        "Accessoires",
        "Trépieds, sacs, batteries, cartes mémoire et filtres : tout ce qui accompagne votre "
        "équipement au quotidien.",
    ),
]

PHOTO_FAQ = [
    (
        "Comment se déroule le paiement ?",
        "Après la validation de votre commande, vous recevez par e-mail un récapitulatif PDF avec "
        "les informations de paiement et la référence à indiquer. Votre commande est préparée dès "
        "réception de votre paiement.",
    ),
    (
        "Quand ma commande est-elle expédiée ?",
        "Votre commande est préparée dès réception de votre paiement : un e-mail vous le confirme. "
        "Le délai de livraison indiqué sur la fiche produit s'applique à partir de ce moment.",
    ),
    (
        "Puis-je modifier ou annuler ma commande ?",
        "Tant que votre paiement n'a pas été confirmé et que la commande n'est pas en préparation, "
        "contactez-nous pour la modifier ou l'annuler sans frais.",
    ),
]

LEGACY_BANK_TITLE = "Banküberweisung"
LEGACY_BANK_INSTRUCTIONS = (
    "Vielen Dank für Ihre Bestellung! Bitte tätigen Sie Ihre Überweisung anhand "
    "der untenstehenden Angaben. Ihre Bestellung wird nach Zahlungseingang versandt."
)


class Command(BaseCommand):
    help = "Prépare le catalogue pour Numérique Photo (masque l'ancien catalogue bois, sans suppression)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run", action="store_true", help="Affiche ce qui serait modifié, sans rien enregistrer."
        )

    def handle(self, *args, dry_run=False, **options):
        with transaction.atomic():
            self._run()
            if dry_run:
                transaction.set_rollback(True)
                self.stdout.write(self.style.WARNING("--dry-run : aucune modification enregistrée."))

    def _log(self, message):
        self.stdout.write(f"  {message}")

    def _run(self):
        self.stdout.write("Catégories Numérique Photo")
        for order, (slug, name, description) in enumerate(PHOTO_CATEGORIES, start=1):
            _, created = Category.objects.get_or_create(
                slug=slug,
                defaults={"name": name, "description": description, "sort_order": order},
            )
            self._log(f"{'créée' if created else 'déjà présente'} : {name}")

        self.stdout.write("Ancien catalogue bois (masqué, conservé en base)")
        legacy_categories = Category.objects.filter(slug__in=LEGACY_CATEGORY_SLUGS, is_active=True)
        for category in legacy_categories:
            self._log(f"catégorie masquée : #{category.pk} {category.name}")
        legacy_categories.update(is_active=False)

        legacy_products = Product.objects.filter(category__slug__in=LEGACY_CATEGORY_SLUGS, is_active=True)
        for product in legacy_products:
            self._log(f"produit masqué : #{product.pk} {product.name}")
        # .update() on purpose: skips the post_save signal (one revalidation per
        # product would be pointless — the frontend refreshes within 60 s anyway).
        legacy_products.update(is_active=False)

        legacy_reviews = Review.objects.filter(is_published=True).filter(
            product__category__slug__in=LEGACY_CATEGORY_SLUGS
        ) | Review.objects.filter(
            is_published=True,
            product__isnull=True,
            author_name__in=[author for author, *_ in LEGACY_REVIEWS],
        )
        for review in legacy_reviews:
            self._log(f"avis dépublié : #{review.pk} {review.author_name}")
        Review.objects.filter(pk__in=[r.pk for r in legacy_reviews]).update(is_published=False)

        legacy_faq = FaqItem.objects.filter(is_published=True, question__in=[q for q, _ in LEGACY_FAQ])
        for item in legacy_faq:
            self._log(f"FAQ dépubliée : #{item.pk} {item.question}")
        legacy_faq.update(is_published=False)

        self.stdout.write("FAQ Numérique Photo")
        for order, (question, answer) in enumerate(PHOTO_FAQ, start=1):
            _, created = FaqItem.objects.get_or_create(
                question=question, defaults={"answer": answer, "sort_order": order}
            )
            self._log(f"{'créée' if created else 'déjà présente'} : {question}")

        self.stdout.write("Réglages du virement bancaire")
        bank = BankTransferSettings.load()
        changed = []
        if bank.title == LEGACY_BANK_TITLE:
            bank.title = BankTransferSettings._meta.get_field("title").default
            changed.append("title")
        if bank.instructions.strip() == LEGACY_BANK_INSTRUCTIONS:
            bank.instructions = BankTransferSettings._meta.get_field("instructions").default
            changed.append("instructions")
        if changed:
            bank.save(update_fields=changed)
            self._log(f"traduit en français : {', '.join(changed)}")
        else:
            self._log("déjà personnalisés, non modifiés")

        self.stdout.write(self.style.SUCCESS("Terminé."))

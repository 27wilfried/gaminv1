from django.conf import settings
from django.db import models

# The Swiss QR-bill printed on order confirmations only supports these two.
CURRENCY_CHOICES = [
    ("CHF", "Franc suisse (CHF)"),
    ("EUR", "Euro (EUR)"),
]


class SiteSettings(models.Model):
    """Singleton-style shop details and currency, editable from the Django admin.
    Read by the storefront (footer, contact and legal pages, prices), the order
    e-mails and the PDF confirmations; every save refreshes the storefront
    (see signals.py)."""

    tagline = models.CharField(
        "Slogan",
        max_length=120,
        blank=True,
        default="Votre équipement. Votre vision.",
        help_text="Phrase affichée dans le pied de page du site.",
    )
    legal_name = models.CharField(
        "Raison sociale",
        max_length=150,
        blank=True,
        help_text="Ex. « Numérique Photo Sàrl ». Utilisée dans les mentions légales, les CGV et la politique de confidentialité.",
    )
    uid = models.CharField("Numéro IDE", max_length=30, blank=True, help_text="Ex. CHE-123.456.789")
    street = models.CharField("Rue et numéro", max_length=150, blank=True)
    postal_code = models.CharField("NPA", max_length=10, blank=True)
    city = models.CharField("Localité", max_length=100, blank=True)
    country = models.CharField("Pays", max_length=60, blank=True, default="Suisse")
    email = models.EmailField(
        "E-mail de contact",
        blank=True,
        default="contact@numeriquephoto.ch",
        help_text="Affiché sur le site, dans les e-mails et les PDF, et utilisé comme adresse de réponse "
        "des e-mails de commande. Le compte d'envoi (serveur SMTP, mot de passe) reste dans le fichier .env.",
    )
    phone = models.CharField("Téléphone", max_length=30, blank=True, help_text="Ex. +41 21 000 00 00")
    opening_hours = models.CharField(
        "Horaires", max_length=200, blank=True, help_text="Ex. « Du lundi au vendredi, de 9 h à 18 h »."
    )
    currency = models.CharField(
        "Devise",
        max_length=3,
        choices=CURRENCY_CHOICES,
        default="CHF",
        help_text="Monnaie affichée sur le site, dans les e-mails, les PDF et le QR-code de paiement. "
        "Attention : changer de devise ne convertit pas les prix, les montants saisis restent identiques. "
        "Les commandes déjà passées gardent leur devise d'origine.",
    )
    updated_at = models.DateTimeField("Dernière modification", auto_now=True)

    class Meta:
        verbose_name = "Coordonnées et devise"
        verbose_name_plural = "Coordonnées et devise"

    def __str__(self):
        return "Coordonnées et devise"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def delete(self, *args, **kwargs):
        pass

    @property
    def address_line(self):
        """« Rue 1, 1000 Lausanne, Suisse » — only the parts that are filled in."""
        locality = " ".join(part for part in (self.postal_code, self.city) if part)
        return ", ".join(part for part in (self.street, locality, self.country if (self.street or locality) else "") if part)

    def identity_lines(self):
        """Lines printed at the bottom of every order e-mail and PDF — only the
        values actually filled in are shown."""
        first = " — ".join(part for part in (settings.SHOP_NAME, self.address_line, self.email, self.phone) if part)
        legal = " — ".join(
            part for part in (self.legal_name, f"IDE {self.uid}" if self.uid else "") if part
        )
        return [line for line in (first, legal) if line]


def format_money(value, currency):
    """« 1299.00 CHF » — the plain-text money format of e-mails, PDFs and the Merchant feed."""
    return f"{value:.2f} {currency}"

from django.db import models


class BankTransferSettings(models.Model):
    """Singleton-style settings for the bank transfer payment method,
    editable from the Django admin — the WooCommerce-style toggle."""

    is_enabled = models.BooleanField(
        default=True, help_text="Enable/disable bank transfer as a payment method at checkout."
    )
    title = models.CharField(
        max_length=120,
        default="Virement bancaire",
        help_text="Libellé affiché au client lors de la commande.",
    )
    instructions = models.TextField(
        default=(
            "Merci pour votre commande ! Veuillez effectuer votre virement à l'aide des "
            "informations ci-dessous. Votre commande est expédiée dès réception du paiement."
        ),
        help_text="Texte affiché au client après sa commande, et repris dans l'e-mail de confirmation.",
    )
    account_holder = models.CharField(max_length=150, blank=True)
    iban = models.CharField(max_length=40, blank=True)
    bic = models.CharField(max_length=20, blank=True)
    bank_name = models.CharField(max_length=150, blank=True)

    # Creditor address — required by the Swiss QR-bill standard for the QR code
    # printed on order confirmation PDFs.
    address_street = models.CharField(
        max_length=150,
        blank=True,
        help_text="Rue et numéro du titulaire du compte (requis pour le QR-code de paiement).",
    )
    address_pcode = models.CharField(
        max_length=20, blank=True, help_text="Code postal du titulaire du compte."
    )
    address_city = models.CharField(
        max_length=100, blank=True, help_text="Ville du titulaire du compte."
    )
    address_country = models.CharField(
        max_length=2,
        default="CH",
        help_text="Code pays ISO à 2 lettres (ex. CH).",
    )

    class Meta:
        verbose_name = "Réglages du virement bancaire"
        verbose_name_plural = "Réglages du virement bancaire"

    def __str__(self):
        return "Réglages du virement bancaire"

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
    def qr_bill_ready(self):
        """Whether enough data is present to generate a valid Swiss QR-bill code."""
        return bool(
            self.iban
            and self.account_holder
            and self.address_pcode
            and self.address_city
        )

import secrets

from django.db import models


class ShippingSettings(models.Model):
    """Singleton-style shipping fee settings, editable from the Django admin —
    a flat fee is applied below a free-shipping threshold."""

    free_shipping_threshold = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=500,
        help_text="Montant du panier (dans la devise du site) à partir duquel la livraison est offerte.",
    )
    shipping_fee = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=29,
        help_text="Frais de livraison (dans la devise du site) appliqués en dessous du seuil ci-dessus.",
    )

    class Meta:
        verbose_name = "Réglages de livraison"
        verbose_name_plural = "Réglages de livraison"

    def __str__(self):
        return "Réglages de livraison"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def delete(self, *args, **kwargs):
        pass

    def compute_shipping_fee(self, subtotal):
        if subtotal >= self.free_shipping_threshold:
            return 0
        return self.shipping_fee


# Choix utilisés par le champ `status` — c'est aussi ce que l'API publique renvoie
# au client final (via get_status_display / status_label).
ORDER_STATUS_CHOICES = [
    ("pending_payment", "En attente de paiement"),
    ("paid", "Payée"),
    ("preparing", "En préparation"),
    ("shipped", "Expédiée"),
    ("delivered", "Livrée"),
    ("cancelled", "Annulée"),
]

# Libellés affichés dans l'admin Django (pour le gérant) — mêmes codes, formulation
# orientée gestion. Voir orders/admin.py.
ORDER_STATUS_LABELS_FR = {
    "pending_payment": "En attente de virement",
    "paid": "Payée",
    "preparing": "En préparation",
    "shipped": "Expédiée",
    "delivered": "Livrée",
    "cancelled": "Annulée",
}


def generate_reference():
    return secrets.token_hex(4).upper()


class Order(models.Model):
    reference = models.CharField(max_length=20, unique=True, default=generate_reference)

    customer_name = models.CharField(max_length=150)
    customer_email = models.EmailField()
    customer_phone = models.CharField(max_length=30, blank=True)

    shipping_address = models.CharField(max_length=255)
    shipping_city = models.CharField(max_length=120)
    shipping_postal_code = models.CharField(max_length=20)

    status = models.CharField(max_length=20, choices=ORDER_STATUS_CHOICES, default="pending_payment")
    payment_method = models.CharField(max_length=50, default="bank_transfer")

    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    shipping_fee = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2)
    # Currency of the shop when the order was placed (see siteconfig.SiteSettings),
    # so e-mails and PDFs of past orders keep their original currency.
    currency = models.CharField("Devise", max_length=3, default="CHF")

    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    paid_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Commande {self.reference} — {self.customer_name}"

    def mark_as_paid(self):
        from django.utils import timezone

        self.status = "paid"
        self.paid_at = timezone.now()
        self.save(update_fields=["status", "paid_at", "updated_at"])


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")

    product_name = models.CharField(max_length=200)
    variant_label = models.CharField(max_length=200, blank=True)
    unit_price = models.DecimalField(max_digits=8, decimal_places=2)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.quantity} × {self.product_name} ({self.variant_label})"

    @property
    def line_total(self):
        if self.unit_price is None:
            return None
        return self.unit_price * self.quantity

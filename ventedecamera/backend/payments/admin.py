from django.contrib import admin

from .models import BankTransferSettings


@admin.register(BankTransferSettings)
class BankTransferSettingsAdmin(admin.ModelAdmin):
    fieldsets = (
        (
            "Activation",
            {
                "fields": ("is_enabled", "title"),
                "description": "Active ou désactive le virement bancaire comme moyen de "
                "paiement proposé au client, comme sur WooCommerce.",
            },
        ),
        (
            "Instructions client",
            {
                "fields": ("instructions",),
                "description": "Ce texte est affiché au client et envoyé par email "
                "après validation de sa commande.",
            },
        ),
        (
            "Coordonnées bancaires",
            {
                "fields": ("account_holder", "iban", "bic", "bank_name"),
                "description": "Jamais affichées publiquement sur le site — uniquement "
                "envoyées par email au client après sa commande.",
            },
        ),
        (
            "Adresse du titulaire (pour le QR-code de paiement)",
            {
                "fields": ("address_street", "address_pcode", "address_city", "address_country"),
                "description": "Requise par la norme suisse QR-facture pour générer le QR-code "
                "de paiement affiché sur le PDF de commande. Sans ces informations, le QR-code "
                "n'apparaîtra pas sur le document (seules les coordonnées bancaires en texte "
                "seront affichées).",
            },
        ),
    )

    def has_add_permission(self, request):
        # Singleton: only one settings row should ever exist.
        return not BankTransferSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False

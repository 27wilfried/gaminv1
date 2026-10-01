from django.contrib import admin

from .models import SiteSettings


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    fieldsets = (
        (
            "Coordonnées",
            {
                "fields": ("street", "postal_code", "city", "country", "phone", "email", "opening_hours"),
                "description": "Affichées dans le pied de page, sur la page Contact, dans les pages légales, "
                "les e-mails et les PDF de commande. Un champ laissé vide n'est pas affiché. "
                "Le site est mis à jour automatiquement à l'enregistrement.",
            },
        ),
        ("Devise", {"fields": ("currency",)}),
        ("Identité", {"fields": ("tagline", "legal_name", "uid")}),
    )

    def has_add_permission(self, request):
        return not SiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False

from django.contrib import admin

from .models import SiteSettings


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    readonly_fields = ("updated_at",)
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
        ("Identité", {"fields": ("tagline", "legal_name", "uid", "registry_court", "registry_number", "euid")}),
        ("Suivi", {"fields": ("updated_at",)}),
    )

    def has_add_permission(self, request):
        return super().has_add_permission(request) and not SiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False

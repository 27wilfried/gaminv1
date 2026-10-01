from django.contrib import admin
from django.utils import timezone

from .emails import send_payment_confirmed_email
from .models import ORDER_STATUS_LABELS_FR, Order, OrderItem, ShippingSettings


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ["line_total"]


@admin.action(description="Marquer comme payée (virement reçu) et notifier le client")
def mark_paid_and_notify(modeladmin, request, queryset):
    updated = 0
    for order in queryset.exclude(status="paid"):
        order.status = "paid"
        order.paid_at = timezone.now()
        order.save(update_fields=["status", "paid_at", "updated_at"])
        send_payment_confirmed_email(order)
        updated += 1
    modeladmin.message_user(request, f"{updated} commande(s) marquée(s) comme payée(s).")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["reference", "customer_name", "status_fr", "total", "created_at"]
    list_filter = ["status", "payment_method"]
    search_fields = ["reference", "customer_name", "customer_email"]
    readonly_fields = [
        "reference", "subtotal", "shipping_fee", "total", "currency", "created_at", "updated_at", "paid_at",
    ]
    inlines = [OrderItemInline]
    actions = [mark_paid_and_notify]

    @admin.display(description="Statut")
    def status_fr(self, obj):
        return ORDER_STATUS_LABELS_FR.get(obj.status, obj.status)


@admin.register(ShippingSettings)
class ShippingSettingsAdmin(admin.ModelAdmin):
    fieldsets = (
        (
            "Frais de livraison",
            {
                "fields": ("free_shipping_threshold", "shipping_fee"),
                "description": "La livraison est offerte dès que le sous-total du panier "
                "atteint le seuil indiqué. En dessous, les frais fixes ci-dessous sont ajoutés "
                "automatiquement au total de la commande.",
            },
        ),
    )

    def has_add_permission(self, request):
        return not ShippingSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False

from django.db import transaction
from django.db.models.signals import post_save
from django.dispatch import receiver

from catalog.signals import trigger_frontend_revalidate

from .models import ShippingSettings


@receiver(post_save, sender=ShippingSettings)
def revalidate_on_shipping_settings_save(sender, instance, **kwargs):
    # The fee and free-shipping threshold appear on every product page, the cart and /livraison.
    transaction.on_commit(lambda: trigger_frontend_revalidate(scope="all"))

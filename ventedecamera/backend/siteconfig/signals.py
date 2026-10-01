from django.db import transaction
from django.db.models.signals import post_save
from django.dispatch import receiver

from catalog.signals import trigger_frontend_revalidate

from .models import SiteSettings


@receiver(post_save, sender=SiteSettings)
def revalidate_on_site_settings_save(sender, instance, **kwargs):
    # Contact details and currency appear on every page (footer, prices).
    transaction.on_commit(lambda: trigger_frontend_revalidate(scope="all"))

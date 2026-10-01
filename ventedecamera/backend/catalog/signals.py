import json
import logging
import urllib.error
import urllib.request

from django.conf import settings
from django.db import transaction
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .models import Category, Product

logger = logging.getLogger(__name__)


def trigger_frontend_revalidate(slug=None, scope="product"):
    """Ask the Next.js frontend to instantly clear its ISR cache — instead of
    waiting up to 60s for the next natural revalidation. scope="product"
    refreshes the catalog pages and (if given) one product page; scope="all"
    refreshes every page (categories appear in the header and footer)."""
    if not settings.REVALIDATE_SECRET:
        return
    body = json.dumps({"slug": slug, "scope": scope}).encode("utf-8")
    request = urllib.request.Request(
        f"{settings.SITE_URL}/revalidate",
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "x-revalidate-secret": settings.REVALIDATE_SECRET,
        },
    )
    try:
        urllib.request.urlopen(request, timeout=5)
    except Exception:
        logger.warning("Frontend revalidate call failed (slug=%s)", slug, exc_info=True)


@receiver(post_save, sender=Product)
def revalidate_on_product_save(sender, instance, **kwargs):
    transaction.on_commit(lambda: trigger_frontend_revalidate(instance.slug))


@receiver(post_delete, sender=Product)
def revalidate_on_product_delete(sender, instance, **kwargs):
    transaction.on_commit(lambda: trigger_frontend_revalidate(instance.slug))


@receiver(post_save, sender=Category)
def revalidate_on_category_save(sender, instance, **kwargs):
    transaction.on_commit(lambda: trigger_frontend_revalidate(scope="all"))


@receiver(post_delete, sender=Category)
def revalidate_on_category_delete(sender, instance, **kwargs):
    transaction.on_commit(lambda: trigger_frontend_revalidate(scope="all"))

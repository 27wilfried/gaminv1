from django.db import migrations

# Demande du client : deux catégories sur le site, Appareils photo puis
# Accessoires. Les autres sont masquées (is_active=False), jamais supprimées :
# les réafficher = cocher « actif » dans l'admin, ou annuler cette migration.
HIDDEN = ["objectifs", "eclairage", "video"]
ORDER = {"appareils-photo": 1, "accessoires": 2}


def two_categories(apps, schema_editor):
    Category = apps.get_model("catalog", "Category")
    Category.objects.filter(slug__in=HIDDEN).update(is_active=False)
    for slug, position in ORDER.items():
        Category.objects.filter(slug=slug).update(is_active=True, sort_order=position)


def show_again(apps, schema_editor):
    Category = apps.get_model("catalog", "Category")
    Category.objects.filter(slug__in=HIDDEN).update(is_active=True)


class Migration(migrations.Migration):
    dependencies = [("catalog", "0011_codes_produit_accessoires")]

    operations = [migrations.RunPython(two_categories, show_again)]

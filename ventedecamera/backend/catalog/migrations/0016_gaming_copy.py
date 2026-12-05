from django.db import migrations


def gaming_copy(apps, schema_editor):
    Category = apps.get_model("catalog", "Category")
    Product = apps.get_model("catalog", "Product")
    for category in Category.objects.filter(slug__in=["playstation", "xbox", "nintendo"]):
        category.description = category.description.replace("photographies d’illustration", "images d’illustration")
        category.save(update_fields=["description"])
    for product in Product.objects.filter(slug__startswith="demo-console-"):
        product.description = product.description.replace("photographie réelle d’illustration", "image réelle d’illustration")
        product.long_description = product.long_description.replace("Photographie d’illustration", "Image d’illustration")
        product.save(update_fields=["description", "long_description"])


class Migration(migrations.Migration):
    dependencies = [("catalog", "0015_noms_francais_admin")]
    operations = [migrations.RunPython(gaming_copy, migrations.RunPython.noop)]

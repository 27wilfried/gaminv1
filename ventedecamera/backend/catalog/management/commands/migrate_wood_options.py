from django.core.management.base import BaseCommand

from catalog.models import Product, ProductWoodOption, WoodEssenceLabel, WoodLength, WoodUnit


class Command(BaseCommand):
    help = (
        "Migrates products still using the old formats×essences (WoodFormat/WoodEssence "
        "many-to-many) configurator into the new ProductWoodOption rows, computing the "
        "final CHF price from base_price × price_factor for each combination."
    )

    def handle(self, *args, **options):
        migrated = 0
        for product in Product.objects.filter(formats__isnull=False, essences__isnull=False).distinct():
            if product.wood_options.exists():
                self.stdout.write(f"Skip {product.name}: already has wood_options.")
                continue

            sort_order = 0
            for essence in product.essences.all():
                essence_obj, _ = WoodEssenceLabel.objects.get_or_create(label=essence.label)
                for fmt in product.formats.all():
                    length_obj, _ = WoodLength.objects.get_or_create(label=fmt.label)
                    unit_obj, _ = WoodUnit.objects.get_or_create(label=fmt.unit)
                    price = round(float(fmt.base_price) * float(essence.price_factor), 2)
                    ProductWoodOption.objects.create(
                        product=product,
                        essence=essence_obj,
                        length=length_obj,
                        unit=unit_obj,
                        price=price,
                        stock=essence.stock,
                        image=essence.image if essence.image else None,
                        sort_order=sort_order,
                    )
                    sort_order += 1
            migrated += 1
            self.stdout.write(self.style.SUCCESS(f"Migrated {product.name}: {sort_order} combinations."))

        self.stdout.write(self.style.SUCCESS(f"Done. {migrated} product(s) migrated."))

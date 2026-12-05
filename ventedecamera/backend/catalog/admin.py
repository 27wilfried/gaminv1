from django import forms
from django.contrib import admin
from django.db.models import Q
from django.http import HttpResponse
from django.utils.html import format_html, format_html_join

from .admin_widgets import DimensionsField, UnitNumberInput
from .merchant_feed import build_merchant_center_csv
from .models import (
    CAMERA_BRANDS,
    Category,
    FaqItem,
    Product,
    ProductImage,
    ProductVariant,
    Review,
    WoodEssenceLabel,
    WoodLength,
    WoodUnit,
)


def export_merchant_center_csv(modeladmin, request, queryset):
    csv_content = build_merchant_center_csv(queryset, request=request)
    response = HttpResponse(csv_content, content_type="text/csv")
    response["Content-Disposition"] = 'attachment; filename="google-merchant-center-feed.csv"'
    return response


export_merchant_center_csv.short_description = "Exporter le flux Google Merchant Center (CSV)"


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "slug", "sort_order", "is_active"]
    list_editable = ["sort_order", "is_active"]
    list_filter = ["is_active"]
    prepopulated_fields = {"slug": ["name"]}
    fields = ["name", "slug", "description", "image", "image_url", "sort_order", "is_active"]


# WoodFormat et WoodEssence (les anciens) ne sont plus utilisés pour le configurateur
# (remplacés par ProductWoodOption, directement sur la fiche produit) — retirés du
# menu admin mais les modèles restent en base pour ne rien casser côté anciennes données.


@admin.register(WoodEssenceLabel)
class WoodEssenceLabelAdmin(admin.ModelAdmin):
    list_display = ["label", "sort_order"]
    list_editable = ["sort_order"]


@admin.register(WoodLength)
class WoodLengthAdmin(admin.ModelAdmin):
    list_display = ["label", "sort_order"]
    list_editable = ["sort_order"]


@admin.register(WoodUnit)
class WoodUnitAdmin(admin.ModelAdmin):
    list_display = ["label", "sort_order"]
    list_editable = ["sort_order"]


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    fields = ["image", "sort_order"]
    form = forms.modelform_factory(ProductImage, fields=["image", "sort_order"], labels={"image": "Photo", "sort_order": "Ordre"})
    extra = 1
    verbose_name = "Photo supplémentaire"
    verbose_name_plural = "Photos supplémentaires (facultatif)"


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    fields = ["label", "price", "sort_order"]
    form = forms.modelform_factory(
        ProductVariant, fields=["label", "price", "sort_order"], labels={"label": "Version", "price": "Prix", "sort_order": "Ordre"}
    )
    extra = 0
    classes = ["collapse"]
    verbose_name = "Version"
    verbose_name_plural = "Versions à prix différents (facultatif) — ex : boîtier nu / kit avec objectif"


class ProductForm(forms.ModelForm):
    # Wider than the stored 14 digits so a code typed with spaces can be cleaned.
    gtin = forms.CharField(
        label="Code-barres GTIN (EAN / UPC)",
        required=False,
        max_length=20,
        help_text=Product._meta.get_field("gtin").help_text,
        widget=forms.TextInput(attrs={"class": "form-control", "inputmode": "numeric"}),
    )
    # Length × width × height on one line; saved in length_cm, width_cm, height_cm.
    dimensions = DimensionsField(label="Dimensions (L × l × H)", help_text="En centimètres, ex : 13,1 × 9,6 × 7,9")

    class Meta:
        model = Product
        fields = "__all__"
        labels = {
            "name": "Nom du produit",
            "category": "Catégorie",
            "price": "Prix",
            "stock": "Stock",
            "image": "Photo principale",
            "description": "Description courte",
            "long_description": "Description détaillée",
            "highlights": "Points clés",
            "badge": "Badge",
            "delivery_estimate": "Délai de livraison",
            "is_active": "Visible sur le site",
            "weight_grams": "Poids",
        }
        help_texts = {
            "description": "1 ou 2 phrases, affichées sous le nom du produit.",
            "long_description": "Un paragraphe par ligne.",
            "highlights": "Un point par ligne.",
            "delivery_estimate": "Ex : 2 à 4 jours ouvrables",
            "is_active": "Décochez pour masquer le produit du site sans le supprimer.",
            "weight_grams": "En grammes, ex : 658",
        }
        widgets = {"weight_grams": UnitNumberInput("g", attrs={"min": "0"})}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Brand as a simple list; a brand typed before this list existed stays selectable.
        brands = list(CAMERA_BRANDS)
        if self.instance.brand and self.instance.brand not in brands:
            brands.append(self.instance.brand)
        self.fields["brand"].widget = forms.Select(choices=[("", "— Aucune —")] + [(b, b) for b in brands])
        self.fields["brand"].help_text = "Facultatif. Fabricant de la console ou de l’accessoire."
        self.fields["category"].queryset = Category.objects.filter(
            Q(is_active=True) | Q(pk=self.instance.category_id)
        )
        self.fields["image"].help_text = "Photo principale du produit."
        for name in ("price", "compare_at_price"):
            if name in self.fields:
                self.fields[name].widget.attrs.setdefault("class", "form-control")
        if "dimensions" in self.fields:
            self.fields["dimensions"].initial = [self.instance.length_cm, self.instance.width_cm, self.instance.height_cm]

    def clean(self):
        data = super().clean()
        if "dimensions" in self.fields:
            dims = data.get("dimensions") or [None, None, None]
            self.instance.length_cm, self.instance.width_cm, self.instance.height_cm = dims
        return data

    def clean_gtin(self):
        # Accept the code as printed on the box: « 4 548736 132696 ».
        return "".join(self.cleaned_data["gtin"].split()).replace("-", "")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    """Short form: the essentials first, the rest folded away. Legacy fields
    (slug, pricing mode, wood options…) stay in the database but are hidden."""

    form = ProductForm
    list_display = ["name", "brand", "category", "price", "stock", "is_active"]
    list_filter = ["category", "brand", "stock", "is_active"]
    search_fields = ["name", "slug", "brand", "sku", "gtin", "mpn"]
    autocomplete_fields = ["accessories"]
    inlines = [ProductImageInline, ProductVariantInline]
    actions = [export_merchant_center_csv]
    readonly_fields = ["merchant_status"]
    fieldsets = (
        (
            "Produit",
            {"fields": ("name", "category", "brand", "price", "compare_at_price", "stock", "image", "description")},
        ),
        (
            "Google Merchant · Identifiants",
            {
                "fields": ("merchant_status", "gtin", "sku", "mpn", "condition"),
                "description": "Le code-barres (GTIN) et le SKU permettent à Google d'identifier le produit exact.",
            },
        ),
        (
            "Google Merchant · Poids et dimensions",
            {"fields": ("weight_grams", "dimensions")},
        ),
        (
            "Google Merchant · Caractéristiques",
            {
                "fields": ("device_type", "color", "resolution", "sensor_size", "connectivity", "warranty"),
                "description": "Facultatif : affiché sur la fiche produit et envoyé à Google.",
            },
        ),
        (
            "Accessoires compatibles",
            {
                "fields": ("accessories",),
                "description": "Pour une console : tapez le nom des accessoires compatibles à proposer sur sa fiche "
                "(seuls les produits de la catégorie Accessoires apparaissent).",
            },
        ),
        (
            "Plus d'options (facultatif)",
            {
                "fields": ("long_description", "highlights", "badge", "delivery_estimate", "is_active"),
                "classes": ("collapse",),
            },
        ),
    )

    class Media:
        css = {"all": ["catalog/admin/product_form.css"]}

    @admin.display(description="Fiche Google")
    def merchant_status(self, obj):
        """The four fields that matter most to Google, and the photo it requires."""
        checks = [
            ("GTIN", obj and obj.gtin),
            ("SKU", obj and obj.sku),
            ("Poids", obj and obj.weight_grams),
            ("Dimensions", obj and obj.length_cm and obj.width_cm and obj.height_cm),
            ("Photo", obj and (obj.image or obj.image_url)),
        ]
        return format_html(
            '<ul class="np-merchant-status">{}</ul>',
            format_html_join(
                "",
                '<li class="{}">{} {}</li>',
                (("ok", "✓", label) if done else ("missing", "✗", label) for label, done in checks),
            ),
        )

    def changelist_view(self, request, extra_context=None):
        extra_context = extra_context or {}
        extra_context["merchant_center_export_url"] = "export-merchant-center/"
        return super().changelist_view(request, extra_context=extra_context)

    def get_urls(self):
        from django.urls import path

        urls = super().get_urls()
        custom = [
            path(
                "export-merchant-center/",
                self.admin_site.admin_view(self.export_all_merchant_center),
                name="catalog_product_export_merchant_center",
            ),
        ]
        return custom + urls

    def export_all_merchant_center(self, request):
        queryset = Product.objects.filter(is_active=True)
        return export_merchant_center_csv(self, request, queryset)


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    """Avis communs à toute la boutique, affichés sur chaque fiche produit."""

    list_display = ["author_name", "rating", "is_published", "created_at"]
    list_filter = ["is_published", "rating"]
    list_editable = ["is_published"]
    fields = ["author_name", "author_location", "rating", "text", "is_published", "created_at"]


@admin.register(FaqItem)
class FaqItemAdmin(admin.ModelAdmin):
    """FAQ commune à toute la boutique, affichée sur chaque fiche produit."""

    list_display = ["question", "sort_order", "is_published"]
    list_editable = ["sort_order", "is_published"]
    list_filter = ["is_published"]
    ordering = ["sort_order", "id"]

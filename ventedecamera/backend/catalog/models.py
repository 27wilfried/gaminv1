from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models
from django.utils import timezone
from django.utils.text import slugify


class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True)
    description = models.TextField(
        blank=True, help_text="Courte introduction affichée en tête de la page catégorie."
    )
    image = models.ImageField(
        upload_to="categories/",
        blank=True,
        null=True,
        help_text="Visuel de la catégorie (format paysage conseillé, 1600 px de large minimum).",
    )
    image_url = models.URLField(blank=True, help_text="URL externe de secours si aucune image n'est téléversée.")
    sort_order = models.PositiveIntegerField(
        default=0, help_text="Ordre d'affichage sur le site (les plus petits en premier)."
    )
    is_active = models.BooleanField(
        default=True,
        help_text="Décochez pour masquer la catégorie du site sans la supprimer.",
    )

    class Meta:
        verbose_name = "catégorie"
        verbose_name_plural = "catégories"
        ordering = ["sort_order", "name"]

    def __str__(self):
        return self.name


# Choix affichés dans l'admin Django. Seuls les CODES ("in_stock", etc.) sont
# stockés en base et renvoyés par l'API : le libellé affiché aux clients est
# géré par le frontend.
STOCK_CHOICES = [
    ("in_stock", "En stock"),
    ("low_stock", "Stock limité"),
    ("preorder", "Précommande"),
    ("out_of_stock", "Rupture de stock"),
]

# Le CODE stocké en base est le texte affiché tel quel au client sur le badge
# produit (pas de traduction côté frontend, contrairement au stock).
BADGE_CHOICES = [
    ("", "Aucun badge"),
    ("Nouveau", "Nouveau"),
    ("Meilleure vente", "Meilleure vente"),
    ("Promo", "Promo"),
    ("Coup de cœur", "Coup de cœur"),
    ("Édition limitée", "Édition limitée"),
]

# Détermine quelle section de prix remplir sur la fiche produit dans l'admin —
# affiché comme un choix unique pour éviter de montrer les 3 sections à la fois.
# Le code "wood_options" est historique (ancien configurateur essence × longueur) :
# il est conservé tel quel en base et sert désormais aux déclinaisons à deux
# critères (ex : couleur × kit).
PRICING_MODE_CHOICES = [
    ("simple", "Prix simple (un seul prix fixe pour ce produit)"),
    ("variants", "Variantes (ex : boîtier nu / kit avec objectif)"),
    ("wood_options", "Déclinaisons à deux critères (ex : couleur × kit), chacune avec son prix"),
]

# Catégorie des accessoires (slug) et marques d'appareils proposées,
# dans l'ordre demandé par le client. Le frontend affiche la même liste dans
# le menu (src/lib/site.ts → cameraBrands).
ACCESSORY_CATEGORY_SLUG = "accessoires"

# État du produit : codes Google Merchant Center (attribut condition).
CONDITION_CHOICES = [
    ("new", "Neuf"),
    ("refurbished", "Reconditionné"),
    ("used", "Occasion"),
]
CAMERA_BRANDS = ["Canon", "Fujifilm", "Sony", "Nikon", "Panasonic"]


def validate_gtin(value):
    """GTIN-8/12/13/14 (EAN, UPC): digits only, valid GS1 check digit —
    Google Merchant Center rejects products with a wrong code."""
    if not value.isdigit() or len(value) not in (8, 12, 13, 14):
        raise ValidationError("Le GTIN doit contenir 8, 12, 13 ou 14 chiffres, sans espace.")
    digits = [int(d) for d in value]
    total = sum(d * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(digits[:-1])))
    if (10 - total % 10) % 10 != digits[-1]:
        raise ValidationError("Ce GTIN n'est pas valide (dernier chiffre incorrect) : vérifiez le code-barres.")


class WoodFormat(models.Model):
    """A length/conditioning option (e.g. 33cm filet, 50cm vrac) shared across products."""

    label = models.CharField(max_length=100)
    base_price = models.DecimalField(max_digits=8, decimal_places=2)
    unit = models.CharField(max_length=30, help_text="e.g. filet, m³, sac, palette")
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.label


class WoodEssence(models.Model):
    """A wood species option (e.g. chêne, hêtre) shared across products."""

    label = models.CharField(max_length=100)
    price_factor = models.DecimalField(
        max_digits=5,
        decimal_places=3,
        default=1,
        help_text="Multiplier applied to the format's base price. 1 = no change.",
    )
    stock = models.CharField(max_length=20, choices=STOCK_CHOICES, default="in_stock")
    image = models.ImageField(upload_to="essences/", blank=True, null=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.label


class Product(models.Model):
    slug = models.SlugField(max_length=160, unique=True)
    name = models.CharField(max_length=200)
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")

    description = models.TextField(blank=True)
    long_description = models.TextField(
        blank=True, help_text="One paragraph per line; shown as separate paragraphs."
    )
    highlights = models.TextField(
        blank=True, help_text="One bullet point per line."
    )

    pricing_mode = models.CharField(
        max_length=20,
        choices=PRICING_MODE_CHOICES,
        default="simple",
        help_text="Choisissez quelle section de prix remplir ci-dessous. Les deux autres "
        "sections sont ignorées, quel que soit leur contenu.",
    )

    brand = models.CharField(
        "marque",
        max_length=100,
        blank=True,
        help_text="Marque du fabricant (ex : Canon, Sony, Fujifilm). Affichée sur le site "
        "et utilisée pour le filtre « Marque ».",
    )

    sku = models.CharField(
        "référence interne (SKU)", max_length=64, blank=True, help_text="Votre propre référence (facultatif)."
    )
    gtin = models.CharField(
        "code-barres GTIN (EAN / UPC)",
        max_length=14,
        blank=True,
        validators=[validate_gtin],
        help_text="Les 8, 12, 13 ou 14 chiffres sous le code-barres de la boîte. Utilisé par Google Shopping.",
    )
    mpn = models.CharField(
        "référence fabricant (MPN)",
        max_length=70,
        blank=True,
        help_text="Référence du modèle chez la marque (ex : ILCE-7M4). Utile à Google si le produit n'a pas de GTIN.",
    )

    # Fiche Google Merchant Center — all optional, sent in the feed when filled.
    condition = models.CharField("état", max_length=20, choices=CONDITION_CHOICES, default="new")
    weight_grams = models.PositiveIntegerField("poids (g)", blank=True, null=True, help_text="Ex : 658")
    length_cm = models.DecimalField("longueur (cm)", max_digits=6, decimal_places=1, blank=True, null=True)
    width_cm = models.DecimalField("largeur (cm)", max_digits=6, decimal_places=1, blank=True, null=True)
    height_cm = models.DecimalField("hauteur (cm)", max_digits=6, decimal_places=1, blank=True, null=True)
    color = models.CharField("couleur", max_length=100, blank=True, help_text="Ex : Noir")
    device_type = models.CharField(
        "type d'appareil", max_length=100, blank=True, help_text="Ex : Hybride, Reflex, Compact, Objectif"
    )
    resolution = models.CharField("résolution", max_length=50, blank=True, help_text="Ex : 33 Mpx")
    sensor_size = models.CharField(
        "taille du capteur", max_length=100, blank=True, help_text="Ex : Plein format (35 mm), APS-C"
    )
    connectivity = models.CharField(
        "connectivité", max_length=200, blank=True, help_text="Ex : Wi-Fi, Bluetooth, USB-C"
    )
    warranty = models.CharField("garantie", max_length=100, blank=True, help_text="Ex : 2 ans")

    format_label = models.CharField(
        max_length=200,
        blank=True,
        help_text="Version vendue, affichée dans le panier pour un produit sans variantes "
        "(ex : « Boîtier nu », « Kit avec 18-55 mm »). Optionnel.",
    )
    humidity = models.CharField(
        max_length=100, blank=True, help_text="Champ hérité de l'ancien catalogue, non affiché sur le site."
    )

    price = models.DecimalField(max_digits=8, decimal_places=2)
    compare_at_price = models.DecimalField(
        "prix barré",
        max_digits=8,
        decimal_places=2,
        blank=True,
        null=True,
        help_text="Prix avant promotion (optionnel). S'il est supérieur au prix, il s'affiche "
        "barré à côté du prix, avec le pourcentage de réduction.",
    )
    unit = models.CharField(
        max_length=30,
        blank=True,
        default="",
        help_text="Unité affichée après le prix (ex : « lot »). Laisser vide pour un article vendu à la pièce.",
    )

    image = models.ImageField(upload_to="products/", blank=True, null=True)
    image_url = models.URLField(blank=True, help_text="Fallback external URL if no uploaded image.")
    badge = models.CharField(max_length=60, blank=True, choices=BADGE_CHOICES)

    stock = models.CharField(max_length=20, choices=STOCK_CHOICES, default="in_stock")
    delivery_estimate = models.CharField(max_length=100, blank=True)

    formats = models.ManyToManyField(WoodFormat, blank=True, related_name="products")
    essences = models.ManyToManyField(WoodEssence, blank=True, related_name="products")

    accessories = models.ManyToManyField(
        "self",
        verbose_name="accessoires compatibles",
        symmetrical=False,
        blank=True,
        related_name="accessory_for",
        limit_choices_to={"category__slug": ACCESSORY_CATEGORY_SLUG},
        help_text="Accessoires proposés sur la fiche de ce produit (catégorie Accessoires).",
    )

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "produit"
        verbose_name_plural = "produits"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        # The admin form no longer shows the slug: build it from the name.
        if not self.slug:
            base = slugify(self.name)[:150] or "produit"
            self.slug, n = base, 2
            while Product.objects.filter(slug=self.slug).exclude(pk=self.pk).exists():
                self.slug, n = f"{base}-{n}", n + 1
        super().save(*args, **kwargs)

    @property
    def has_configurator(self):
        return self.wood_options.exists()

    def wood_lengths(self):
        """Distinct length options across this product's wood combinations, in sort order."""
        seen = {}
        for opt in self.wood_options.select_related("length", "unit"):
            seen.setdefault(opt.length.label, opt.unit.label)
        return list(seen.items())

    def wood_essences_available(self):
        """Distinct essence labels across this product's wood combinations, in sort order."""
        seen = []
        for opt in self.wood_options.select_related("essence"):
            if opt.essence.label not in seen:
                seen.append(opt.essence.label)
        return seen

    def _all_reviews(self):
        """Reviews shown on this product's page: those tied to it specifically,
        plus the shop-wide reviews (product is null) shown on every product."""
        return Review.objects.filter(
            models.Q(product=self) | models.Q(product__isnull=True),
            is_published=True,
        )

    @property
    def rating(self):
        agg = self._all_reviews().aggregate(models.Avg("rating"))["rating__avg"]
        return round(agg, 1) if agg else 0

    @property
    def review_count(self):
        return self._all_reviews().count()

    def long_description_paragraphs(self):
        return [p for p in self.long_description.splitlines() if p.strip()]

    def highlight_items(self):
        return [h for h in self.highlights.splitlines() if h.strip()]


class ProductImage(models.Model):
    """Extra gallery photos for a product, in addition to `Product.image`."""

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="gallery_images")
    image = models.ImageField(upload_to="products/gallery/", blank=True, null=True)
    image_url = models.URLField(blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return f"{self.product.name} — image {self.pk}"


class ProductVariant(models.Model):
    """Simple conditioning variant for products without the format×essence configurator
    (e.g. granulés: 1 sac vs palette)."""

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    label = models.CharField(max_length=150)
    price = models.DecimalField(max_digits=8, decimal_places=2)
    unit = models.CharField(max_length=30)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return f"{self.product.name} — {self.label}"


class WoodLength(models.Model):
    """Reference list for the configurator's second axis (ex : Boîtier nu, Kit 24-105 mm),
    editable from the product form via the '+' button. Historically a wood length,
    hence the model name — kept to avoid renaming the table."""

    label = models.CharField(max_length=100, unique=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "label"]
        verbose_name = "Option de déclinaison : configuration"
        verbose_name_plural = "Options de déclinaison : configurations"

    def __str__(self):
        return self.label


class WoodUnit(models.Model):
    """Reference list of buyable units (ex : pièce, lot), editable from the
    product form via the '+' button, like Category."""

    label = models.CharField(max_length=30, unique=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "label"]
        verbose_name = "Unité"
        verbose_name_plural = "Unités"

    def __str__(self):
        return self.label


class WoodEssenceLabel(models.Model):
    """Reference list for the configurator's first axis (ex : Noir, Argent),
    editable from the product form via the '+' button. Historically a wood species,
    hence the model name — kept to avoid renaming the table. Distinct from the
    legacy WoodEssence model (unused, kept only for old data)."""

    label = models.CharField(max_length=100, unique=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "label"]
        verbose_name = "Option de déclinaison : finition / couleur"
        verbose_name_plural = "Options de déclinaison : finitions / couleurs"

    def __str__(self):
        return self.label


class ProductWoodOption(models.Model):
    """One buyable combination of the two configurator axes for a product
    (ex : Noir × Kit 24-105 mm), with its own final price in CHF. Historically
    a wood essence × length combination, hence the model and field names."""

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="wood_options")
    essence = models.ForeignKey(
        WoodEssenceLabel,
        on_delete=models.PROTECT,
        related_name="wood_options",
        verbose_name="finition / couleur",
    )
    length = models.ForeignKey(
        WoodLength,
        on_delete=models.PROTECT,
        related_name="wood_options",
        verbose_name="configuration",
    )
    unit = models.ForeignKey(WoodUnit, on_delete=models.PROTECT, related_name="wood_options")
    price = models.DecimalField(max_digits=8, decimal_places=2, help_text="Prix final en CHF pour cette déclinaison.")
    stock = models.CharField(max_length=20, choices=STOCK_CHOICES, default="in_stock")
    image = models.ImageField(
        upload_to="wood_options/",
        blank=True,
        null=True,
        help_text="Photo de cette déclinaison (optionnel).",
    )
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]
        verbose_name = "Déclinaison (finition × configuration)"
        verbose_name_plural = "Déclinaisons (finition × configuration)"

    def __str__(self):
        return f"{self.product.name} — {self.essence.label} {self.length.label}"


class FaqItem(models.Model):
    """Shop-wide FAQ, shown on every product page (not tied to a specific product)."""

    question = models.CharField(max_length=255)
    answer = models.TextField()
    sort_order = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(
        default=True, help_text="Décochez pour masquer la question du site sans la supprimer."
    )

    class Meta:
        ordering = ["sort_order", "id"]
        verbose_name = "question fréquente"
        verbose_name_plural = "questions fréquentes"

    def __str__(self):
        return self.question


class Review(models.Model):
    """A review can be tied to a specific product, or shared across the whole shop
    when `product` is null (shown on every product page)."""

    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="reviews", blank=True, null=True
    )
    author_name = models.CharField(max_length=120)
    author_location = models.CharField(max_length=120, blank=True)
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    text = models.TextField()
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(
        default=timezone.now,
        help_text="Date affichée au client comme date de l'avis.",
    )

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "avis client"
        verbose_name_plural = "avis clients"

    def __str__(self):
        return f"{self.author_name} — {self.rating}★"

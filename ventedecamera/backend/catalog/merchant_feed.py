import csv
import io
import re

from django.conf import settings

from siteconfig.models import SiteSettings, format_money

AVAILABILITY_MAP = {
    "in_stock": "in stock",
    "low_stock": "in stock",
    "preorder": "preorder",
    "out_of_stock": "out of stock",
}

# Google Product Taxonomy ID for "Cameras & Optics". Using the numeric ID
# (rather than the text path) is Google's recommended, translation-proof way to
# set google_product_category.
GOOGLE_PRODUCT_CATEGORY_ID = "141"

# Google rejects/flags promotional or decorative characters (emoji, symbols) in
# title/description — strip anything outside printable Latin text and basic punctuation.
_DISALLOWED_CHARS_RE = re.compile(
    "["
    "\U0001F300-\U0001FAFF"  # emoji & pictographs
    "\U00002190-\U000027BF"  # arrows, misc symbols, dingbats
    "\U0001F1E6-\U0001F1FF"  # regional indicators
    "]+"
)

FEED_COLUMNS = [
    "id",
    "title",
    "description",
    "link",
    "image_link",
    "availability",
    "price",
    "sale_price",
    "condition",
    "brand",
    "gtin",
    "mpn",
    "google_product_category",
    "identifier_exists",
    "product_type",
    "color",
    "product_weight",
    "product_length",
    "product_width",
    "product_height",
    "shipping_weight",
    "shipping_length",
    "shipping_width",
    "shipping_height",
]

# Technical specs without a dedicated Google attribute are sent as
# product_detail ("section:attribute:value"), one repeated column each —
# Google's syntax for repeated attributes in a text feed.
PRODUCT_DETAILS = [
    ("Caractéristiques", "Type d'appareil", "device_type"),
    ("Caractéristiques", "Résolution", "resolution"),
    ("Caractéristiques", "Taille du capteur", "sensor_size"),
    ("Caractéristiques", "Connectivité", "connectivity"),
    ("Garantie", "Durée de garantie", "warranty"),
]


def _absolute_image_url(product, request=None):
    if product.image:
        url = product.image.url
    elif product.image_url:
        url = product.image_url
    else:
        return ""
    if url.startswith("http"):
        return url
    base = request.build_absolute_uri("/") if request else settings.BACKEND_URL
    return base.rstrip("/") + url


def _clean_text(text):
    text = _DISALLOWED_CHARS_RE.sub("", text)
    return " ".join(text.split())


def _clean_description(product):
    return _clean_text(product.description or product.name)


def _price_columns(product, currency):
    """Google expects the regular price in `price` and the discounted one in
    `sale_price` — only when a higher "compare at" price is set."""
    if product.compare_at_price and product.compare_at_price > product.price:
        return format_money(product.compare_at_price, currency), format_money(product.price, currency)
    return format_money(product.price, currency), ""


def _number(value):
    """1.0 -> "1", 13.5 -> "13.5" (Google wants a dot, no trailing zeros)."""
    return format(value.normalize(), "f") if hasattr(value, "normalize") else str(value)


def _size_columns(product):
    """Product weight and dimensions, also used as shipping values (Google
    uses the shipping ones for weight-based delivery rates)."""
    columns = {}
    if product.weight_grams:
        columns["product_weight"] = columns["shipping_weight"] = f"{product.weight_grams} g"
    for side in ("length", "width", "height"):
        value = getattr(product, f"{side}_cm")
        if value:
            columns[f"product_{side}"] = columns[f"shipping_{side}"] = f"{_number(value)} cm"
    return columns


def _product_details(product):
    details = []
    for section, name, field in PRODUCT_DETAILS:
        value = _clean_text(getattr(product, field)).replace(":", " ").replace(",", " /")
        details.append(f"{section}:{name}:{value}" if value else "")
    return details


def build_merchant_center_rows(products, request=None):
    rows = []
    currency = SiteSettings.load().currency
    for product in products:
        price, sale_price = _price_columns(product, currency)
        category = product.category.name if product.category_id else ""
        rows.append(
            {
                # The SKU is the natural Google ID; products without one keep their web address.
                "id": product.sku or product.slug,
                "title": _clean_text(product.name),
                "description": _clean_description(product),
                "link": f"{settings.SITE_URL.rstrip('/')}/produit/{product.slug}",
                "image_link": _absolute_image_url(product, request),
                "availability": AVAILABILITY_MAP.get(product.stock, "in stock"),
                "price": price,
                "sale_price": sale_price,
                "condition": product.condition or "new",
                "brand": product.brand or settings.SHOP_NAME,
                "gtin": product.gtin,
                "mpn": product.mpn,
                "google_product_category": GOOGLE_PRODUCT_CATEGORY_ID,
                # Google wants a GTIN, or a real brand with its MPN; otherwise "no".
                "identifier_exists": "yes" if product.gtin or (product.brand and product.mpn) else "no",
                "product_type": " > ".join(filter(None, [category, _clean_text(product.device_type)])),
                "color": _clean_text(product.color),
                **_size_columns(product),
                "product_detail": _product_details(product),
            }
        )
    return rows


def build_merchant_center_csv(products, request=None) -> str:
    """Builds a Google Merchant Center compatible product feed as CSV text,
    UTF-8 BOM-prefixed so Excel/Sheets detect the encoding correctly instead
    of mis-rendering accented characters as mojibake."""
    buffer = io.StringIO()
    buffer.write(chr(0xFEFF))
    writer = csv.writer(buffer)
    writer.writerow(FEED_COLUMNS + ["product_detail"] * len(PRODUCT_DETAILS))
    for row in build_merchant_center_rows(products, request=request):
        writer.writerow([row.get(column, "") for column in FEED_COLUMNS] + row["product_detail"])
    return buffer.getvalue()

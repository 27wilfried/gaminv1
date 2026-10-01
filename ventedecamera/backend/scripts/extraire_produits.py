"""Récupère des fiches produit d'une boutique WooCommerce (ex : swisscamera.ch)
et prépare, dans deploy/, les deux fichiers à envoyer sur le serveur :

    import-produits.zip   les produits (produits.json) et leurs photos
    import-produits.py    le script qui les crée (python manage.py shell < ~/import-produits.py)

    venv/Scripts/python.exe scripts/extraire_produits.py https://swisscamera.ch/produit/xxx/ [autres liens…]
    venv/Scripts/python.exe scripts/extraire_produits.py liens.txt      # un lien par ligne

Les données viennent de l'API publique WooCommerce (/wp-json/wc/store/v1/products).
Deux modèles de fiche sont lus : celui de Canon (texte, « Caractéristiques »)
et le tableau « Spécifications principales » (libellé puis valeur). Rien n'est
inventé : un champ absent de la fiche reste vide. Voir DEPLOIEMENT.md.
"""
import html
import json
import re
import shutil
import sys
import unicodedata
import urllib.parse
import urllib.request
import zipfile
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "deploy" / "import-produits.zip"
SERVER_SCRIPT = ROOT / "scripts" / "import_produits_serveur.py"
USER_AGENT = "Mozilla/5.0 (compatible; NumeriquePhoto-import/1.0)"

BRANDS = ["Canon", "Fujifilm", "Sony", "Nikon", "Panasonic", "Tamron", "Sigma", "Samyang", "Zeiss", "Viltrox"]
# The source shop's categories are unreliable (lenses filed under « Appareils
# photo »): the product name decides. Bodies and kits are cameras.
CAMERA_NAME = re.compile(
    r"\b(EOS|PowerShot|Alpha|Cyber-?shot|RX\d+|X-[THSEM]\d|X100|GFX|Lumix|Z\s?(?:5|6|7|8|9|30|50|fc|f)(?:I{1,3})?)\b|bo[iî]tier|appareil photo",
    re.I,
)
LENS_NAME = re.compile(r"\bobjectif\b|nikkor|\bFE\s\d|\bRF\s\d|\bEF\s\d|tamron|sigma|samyang|\d+(?:-\d+)?\s?mm\s*f", re.I)
COMPACT_NAME = re.compile(r"PowerShot|Cyber-?shot|RX100|X100", re.I)
REFLEX_NAME = re.compile(r"EOS[- ]1D|EOS \d+D\b|reflex", re.I)
SUPERSCRIPTS = str.maketrans("", "", "⁰¹²³⁴⁵⁶⁷⁸⁹™")
NUMBER = r"\d+(?:[.,]\d+)?"


def get(url):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def lines_of(fragment):
    """HTML → text lines (paragraphs, list items, table cells)."""
    fragment = re.sub(r"(?is)<(script|style|button)[^>]*>.*?</\1>", lambda m: "\n" + re.sub("<[^>]+>", "", m.group(0)) + "\n", fragment)
    fragment = re.sub(r"(?i)<br\s*/?>|</(p|li|h\d|div|dt|dd|tr|section|td|th)>", "\n", fragment)
    fragment = re.sub(r"<[^>]+>", "", fragment)
    text = html.unescape(fragment).translate(SUPERSCRIPTS).replace("\xa0", " ")
    return [re.sub(r"\s+", " ", line).strip() for line in text.splitlines() if line.strip() and line.strip() != "•"]


def section(lines, title, stops):
    """Lines after the heading `title` up to the next heading in `stops`."""
    if title not in lines:
        return []
    out = []
    for line in lines[lines.index(title) + 1:]:
        if line in stops or re.match(r"^Inclus dans ce kit", line):
            break
        out.append(line)
    return out


def slug(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:80]


def decimal(text):
    return Decimal(text.replace(",", "."))


def to_cm(value, unit="mm"):
    cm = decimal(value) / (10 if unit == "mm" else 1)
    return str(cm.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


def to_grams(value, unit="g"):
    return int(decimal(value) * (1000 if unit == "kg" else 1))


def pretty_mpx(value):
    number = decimal(value).normalize()
    return f"{format(number, 'f').replace('.', ',')} Mpx"


def sensor_label(text):
    lower = text.lower()
    if "plein format" in lower or "full frame" in lower:
        return "Plein format"
    if "aps-c" in lower or "format dx" in lower:
        return "APS-C"
    if re.search(r'1\s?(″|"|pouce)|type 1[.,]0', text):
        return "1 pouce"
    if "moyen format" in lower:
        return "Moyen format"
    if "micro 4/3" in lower or "micro quatre tiers" in lower:
        return "Micro 4/3"
    return ""


def wireless(text):
    lower = text.lower().replace("wifi", "wi-fi")
    return ", ".join(k for k in ("Wi-Fi", "Bluetooth", "NFC") if k.lower() in lower)


def first_sentence(text):
    match = re.match(r"(.+?[.!?])(\s|$)", text)
    return match.group(1) if match else text


# --- Modèle « Spécifications principales » (tableau libellé → valeur) --------

def value_after(lines, label, start=0, end=None):
    """Value printed after the label line, joined with its « , xxx » continuations."""
    end = len(lines) if end is None else end
    for i in range(start, end):
        if lines[i] == label:
            values = []
            for line in lines[i + 1:end]:
                if line == "i" or line == label:
                    continue
                if values and not line.startswith(","):
                    break
                values.append(line.lstrip(", ").strip())
            return ", ".join(v for v in values if v)
    return ""


def parse_spec_table(desc, short):
    facts = {}
    start = desc.index("Dimensions du produit") if "Dimensions du produit" in desc else None
    if start is not None:
        end = next((i for i in range(start + 1, len(desc)) if desc[i].startswith("Dimensions de l")), len(desc))
        size = {}
        for key in ("Largeur", "Longueur", "Hauteur", "Diamètre", "Poids"):
            match = re.match(rf"({NUMBER})\s*(mm|cm|g|kg)$", value_after(desc, key, start, end))
            if match:
                size[key] = match.groups()
        if "Poids" in size:
            facts["weight_grams"] = to_grams(*size["Poids"])
        if "Diamètre" in size and "Longueur" in size:  # lens: diameter × diameter × length
            facts["length_cm"] = to_cm(*size["Longueur"])
            facts["width_cm"] = facts["height_cm"] = to_cm(*size["Diamètre"])
        elif all(k in size for k in ("Largeur", "Longueur", "Hauteur")):
            # Their « Largeur » is the long side and « Longueur » the depth.
            facts["length_cm"] = to_cm(*size["Largeur"])
            facts["width_cm"] = to_cm(*size["Longueur"])
            facts["height_cm"] = to_cm(*size["Hauteur"])
    facts["mpn"] = value_after(desc, "Réf. du fabricant")
    colors = [desc[i + 1] for i, line in enumerate(desc[:-1]) if line == "Couleur" and desc[i + 1] != "Couleur"]
    facts["color"] = colors[0] if colors else ""
    pixels = re.match(rf"({NUMBER})\s*Mpx", value_after(desc, "Résolution du capteur d’image"))
    facts["resolution"] = pretty_mpx(pixels.group(1)) if pixels else ""
    facts["sensor_size"] = sensor_label(value_after(desc, "Format du capteur d’image"))
    facts["connectivity"] = wireless(value_after(desc, "Transmission sans fil"))
    for lines in (short, desc):
        for i, line in enumerate(lines[:-1]):
            if re.search(r"(?i)swiss garantie|garantie suisse", line):
                years = re.match(r"(\d+)\s*ans?", lines[i + 1])
                if years:
                    facts["warranty"] = f"{years.group(1)} ans (garantie suisse)"
                    break
        if facts.get("warranty"):
            break

    points = [l for l in short if re.match(r"^[^.:]{2,45} : ", l)]
    body = [l for l in short if l not in points and not re.search(r"(?i)swiss garantie|garantie suisse|^\d+ ans de", l)]
    texts = {
        "description": first_sentence(body[0]) if body else "",
        "long_description": "\n".join(body),
        "highlights": "\n".join(points),
    }
    return facts, texts


# --- Modèle Canon (texte, « Caractéristiques ») ------------------------------

def parse_canon(desc, short):
    facts = {}
    heads = {"Caractéristiques", "Caractéristiques détaillées", "Caractéristiques principales", "Contenu de la boîte", "Compatibilité"}
    cut = next((i for i, l in enumerate(desc) if re.match(r"^(Caractéristiques|Dimensions|Poids)", l)), len(desc))
    intro = desc[:cut]
    features = section(desc, "Caractéristiques", heads)
    points = section(short, "Caractéristiques principales", heads)
    if not points:
        points = [l for l in short if not re.match(r"(?i)^(garantie|large gamme|inclus dans ce kit|contenu de la bo)", l) and l not in heads][:5]
    in_box = section(short, "Contenu de la boîte", heads)
    compatible = section(short, "Compatibilité", heads)

    # Weight and dimensions: first in « Caractéristiques », else anywhere.
    for i, line in enumerate(desc):
        ahead = desc[i + 1:i + 4]
        if line.startswith("Dimensions") and "length_cm" not in facts:
            dims_line = next((a for a in ahead if re.search(rf"{NUMBER}\s*×\s*{NUMBER}", a)), "")
            numbers = re.findall(NUMBER, dims_line)
            if len(numbers) >= 3 and "Diamètre" not in line:  # L × H × P
                facts["length_cm"], facts["height_cm"], facts["width_cm"] = (to_cm(n) for n in numbers[:3])
            elif len(numbers) == 2 and "Diamètre" in line:  # lens: diameter × length
                facts["width_cm"] = facts["height_cm"] = to_cm(numbers[0])
                facts["length_cm"] = to_cm(numbers[1])
        if line.startswith("Poids") and "weight_grams" not in facts:
            for a in ahead:
                match = re.match(rf"^(?:env(?:iron)?\.?\s*)?({NUMBER})\s*(g|kg)?$", a, re.I)
                if match:
                    facts["weight_grams"] = to_grams(match.group(1), match.group(2) or "g")
                    break

    known = " ".join(short + intro + features)
    pixels = re.search(rf"({NUMBER})\s*(?:millions de pixels|mégapixels)", known)
    facts["resolution"] = pretty_mpx(pixels.group(1)) if pixels else ""
    facts["sensor_size"] = sensor_label(" ".join(points + intro)) or sensor_label(known)
    facts["connectivity"] = wireless(known)
    facts["warranty"] = next((m.group(1) for m in (re.match(r"Garantie incluse de (.+)$", l) for l in short) if m), "")

    long_description = list(intro)
    if in_box:
        long_description.append("Contenu de la boîte : " + ", ".join(in_box) + ".")
    if compatible:
        long_description.append("Compatible avec : " + ", ".join(compatible) + ".")
    texts = {
        "description": first_sentence(intro[0]) if intro else "",
        "long_description": "\n".join(long_description),
        "highlights": "\n".join(points + [f for f in features if not re.match(r"^(Dimensions|Poids|Environ)", f)]),
    }
    return facts, texts


def extract(url):
    parts = urllib.parse.urlparse(url)
    product_slug = [p for p in parts.path.split("/") if p][-1]
    api = f"{parts.scheme}://{parts.netloc}/wp-json/wc/store/v1/products?slug={urllib.parse.quote(product_slug)}"
    found = json.loads(get(api))
    if not found:
        raise ValueError("produit introuvable sur la boutique")
    p = found[0]

    name = html.unescape(p["name"]).strip().rstrip(" ,;")
    short = lines_of(p.get("short_description", ""))
    desc = lines_of(p.get("description", ""))
    facts, texts = (parse_spec_table if "Spécifications principales" in desc else parse_canon)(desc, short)

    categories = [html.unescape(c["name"]) for c in p.get("categories", [])]
    is_camera = bool(CAMERA_NAME.search(name)) or (not LENS_NAME.search(name) and "Appareils photo" in categories)
    if is_camera:
        device = "Compact" if COMPACT_NAME.search(name) else "Reflex" if (REFLEX_NAME.search(name) or "Reflex" in categories) else "Hybride"
    else:
        device = "Objectif" if LENS_NAME.search(name) or "Objectifs" in categories else ""
        # Resolution / sensor / wireless describe camera bodies only.
        facts.update(resolution="", sensor_size="", connectivity="")
    brand = next((b for b in BRANDS if re.search(rf"\b{b}\b", name, re.I)), "")
    brand = brand or ("Nikon" if re.search(r"nikkor", name, re.I) else "")

    minor = int(p["prices"].get("currency_minor_unit", 2))
    price = Decimal(p["prices"]["price"]) / (10**minor)
    regular = Decimal(p["prices"]["regular_price"] or p["prices"]["price"]) / (10**minor)

    images, seen = [], set()
    for image in p.get("images", []):
        if image["src"] not in seen:
            seen.add(image["src"])
            images.append(image["src"])

    product = {
        "source": url,
        "name": name,
        "category": "appareils-photo" if is_camera else "accessoires",
        "brand": brand,
        "price": str(price.quantize(Decimal("0.01"))),
        "compare_at_price": str(regular.quantize(Decimal("0.01"))) if regular > price else None,
        "stock": "in_stock" if p.get("is_in_stock") else "out_of_stock",
        "condition": "new",
        "gtin": "",
        "sku": "",
        "mpn": "",
        "weight_grams": None,
        "length_cm": None,
        "width_cm": None,
        "height_cm": None,
        "color": "",
        "device_type": device,
        "resolution": "",
        "sensor_size": "",
        "connectivity": "",
        "warranty": "",
        **texts,
        "image_urls": images,
    }
    product.update({k: v for k, v in facts.items() if v not in (None, "")})
    if not product["description"]:
        fallback = (product["long_description"] or product["highlights"]).splitlines()[0] if (product["long_description"] or product["highlights"]) else ""
        product["description"] = first_sentence(fallback)
    return product


def main(args):
    urls = []
    for arg in args:
        if arg.startswith("http"):
            urls.append(arg)
        elif Path(arg).is_file():
            urls += [l.strip() for l in Path(arg).read_text(encoding="utf-8").splitlines() if l.strip().startswith("http")]
    if not urls:
        sys.exit(__doc__)

    OUT.parent.mkdir(exist_ok=True)
    products, failures = [], []
    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as archive:
        for n, url in enumerate(urls, start=1):
            print(f"\n[{n}/{len(urls)}] {url}")
            try:
                product = extract(url)
            except Exception as error:  # one broken link must not stop the others
                failures.append(url)
                print(f"  ECHEC  {error}")
                continue
            product["images"] = []
            for i, image_url in enumerate(product.pop("image_urls"), start=1):
                ext = Path(urllib.parse.urlparse(image_url).path).suffix.lower() or ".jpg"
                name = f"images/{slug(product['name'])}-{i:02d}{ext}"
                try:
                    archive.writestr(name, get(image_url))
                    product["images"].append(name)
                except Exception as error:
                    print(f"  photo ignorée ({error}) : {image_url}")
            products.append(product)
            empty = [k for k in ("gtin", "sku", "mpn", "weight_grams", "length_cm", "color", "warranty") if not product[k]]
            print(f"  OK  {product['name']}")
            print(f"      {product['price']} CHF | {product['category']} ({product['device_type'] or '?'}) | {product['brand'] or 'marque ?'} | {len(product['images'])} photos")
            dims = f"{product['length_cm']} × {product['width_cm']} × {product['height_cm']} cm" if product["length_cm"] else "—"
            print(f"      poids {product['weight_grams'] or '—'} g | {dims} | {product['resolution'] or '—'} | {product['sensor_size'] or '—'} | {product['connectivity'] or '—'} | MPN {product['mpn'] or '—'} | {product['color'] or '—'} | garantie {product['warranty'] or '—'}")
            print(f"      vides : {', '.join(empty) or 'aucun'}")
        archive.writestr("produits.json", json.dumps(products, ensure_ascii=False, indent=2))
    shutil.copyfile(SERVER_SCRIPT, OUT.with_suffix(".py"))

    print(f"\n{len(products)} produit(s) prêt(s), {len(failures)} échec(s)")
    print(f"  {OUT}  ({OUT.stat().st_size / 1024 / 1024:.1f} Mo)")
    print(f"  {OUT.with_suffix('.py')}")
    if failures:
        print("Liens en échec :\n  " + "\n  ".join(failures))


if __name__ == "__main__":
    main(sys.argv[1:])

from django.core.management.base import BaseCommand

from catalog.models import (
    Category,
    FaqItem,
    Product,
    ProductWoodOption,
    Review,
    WoodEssenceLabel,
    WoodLength,
    WoodUnit,
)
from payments.models import BankTransferSettings

DEFAULT_FAQ = [
    (
        "Innerhalb welcher Frist werde ich beliefert?",
        "Bestellungen werden nach Zahlungseingang vorbereitet und innerhalb von 5 bis 7 "
        "Werktagen in der ganzen Schweiz geliefert.",
    ),
    (
        "Wie läuft die Zahlung per Überweisung ab?",
        "Nach Bestätigung Ihrer Bestellung erhalten Sie per E-Mail unsere Bankverbindung "
        "und die anzugebende Referenz. Die Bestellung wird nach Zahlungseingang vorbereitet.",
    ),
    (
        "Wie lagere ich das Holz nach Erhalt richtig?",
        "Lagern Sie das Holz erhöht vom Boden, geschützt vor Regen, aber belüftet, "
        "idealerweise unter einem einseitig offenen Unterstand, um einen niedrigen "
        "Feuchtigkeitsgehalt zu bewahren.",
    ),
]

SHOP_REVIEWS = [
    ("Markus D.", "Zürich", 5, "Einwandfreies Holz, gut trocken, in 2 Tagen geliefert. Die Zahlung per Überweisung war sehr einfach."),
    ("Sophie L.", "Bern", 5, "Sehr zufrieden mit der Holzqualität. Ein Feuer, das den ganzen Abend hält, genau das, was ich brauchte."),
    ("Julian P.", "Basel", 4, "Einfache und schnelle Bestellung, Lieferung auf Palette perfekt. Ich empfehle es ohne zu zögern weiter."),
    ("Amanda R.", "Luzern", 5, "Zweite Bestellung dieses Jahr, immer noch genauso zuverlässig bei Qualität und angekündigten Fristen."),
]


class Command(BaseCommand):
    help = "Seed the database with the shop's initial catalog data (matches the frontend mock)."

    def handle(self, *args, **options):
        BankTransferSettings.load()

        scheite, _ = Category.objects.get_or_create(slug="scheite", defaults={"name": "Scheite"})
        pellets, _ = Category.objects.get_or_create(slug="pellets", defaults={"name": "Pellets"})
        anzuender, _ = Category.objects.get_or_create(slug="anzuender", defaults={"name": "Anzünder"})

        # (length_label, unit, base_price)
        lengths_data = [
            ("25 cm — Netz à 40L", "Netz", 6.4),
            ("33 cm — Netz à 40L", "Netz", 6.9),
            ("50 cm — lose im m³", "m³", 89),
        ]
        # (essence_label, price_factor, stock)
        essences_data = [
            ("Eiche", 1, "in_stock"),
            ("Buche", 1.07, "in_stock"),
            ("Hainbuche", 1.03, "low_stock"),
            ("Birke", 0.92, "in_stock"),
            ("Kirschbaum", 1.15, "preorder"),
        ]

        scheite_product, created = Product.objects.get_or_create(
            slug="brennholz-scheite",
            defaults=dict(
                name="Brennholzscheite",
                category=scheite,
                format_label="Format und Holzart wählen",
                humidity="< 20 % Feuchtigkeit",
                price=6.4,
                unit="/ Netz",
                image_url="https://images.unsplash.com/photo-1758519395874-32df1faf31ed?fm=jpg&q=80&w=800&auto=format&fit=crop",
                badge="Bestseller",
                description=(
                    "Mindestens 24 Monate getrocknete Scheite, ein langes Feuer und ein "
                    "hoher Heizwert für lange Winterabende. Wählen Sie Ihre bevorzugte "
                    "Länge und Holzart."
                ),
                long_description="\n".join([
                    "Unsere Scheite werden gespalten und mindestens 24 Monate lang an der frischen Luft unter belüftetem Unterstand natürlich getrocknet, ohne Ofentrocknung oder chemische Behandlung. Diese langsame Trocknung bewahrt die Holzstruktur und verleiht ihm von Anfang an einen optimalen Heizwert.",
                    "Jede Holzart hat ihre eigenen Verbrennungseigenschaften: Eiche für ein langes Feuer und anhaltende Glut, Buche für eine gleichmässige, kräftige Flamme, Hainbuche für eine langsame Verbrennung, ideal für grosse Feuerstellen, Birke für eine schnelle Entzündung und Kirschbaum für seinen charakteristischen Duft am Ende der Verbrennung.",
                    "Das Holz wird sauber, kalibriert und einsatzbereit geliefert, ob für einen Holzofen, einen geschlossenen Kamineinsatz oder einen offenen Kamin.",
                ]),
                highlights="\n".join([
                    "Mindestens 24 Monate an der frischen Luft getrocknet",
                    "Ohne chemische Behandlung oder Zusatzstoffe",
                    "Kalibriert für Öfen, Kamineinsätze und offene Feuerstellen",
                    "5 Holzarten zur Wahl, Preis je nach Holzart angepasst",
                ]),
                stock="in_stock",
                delivery_estimate="Geliefert in 5-7 Tagen",
            ),
        )
        if created and not scheite_product.wood_options.exists():
            sort_order = 0
            for essence_label, factor, stock in essences_data:
                essence_obj, _ = WoodEssenceLabel.objects.get_or_create(label=essence_label)
                for length_label, unit_label, base_price in lengths_data:
                    length_obj, _ = WoodLength.objects.get_or_create(label=length_label)
                    unit_obj, _ = WoodUnit.objects.get_or_create(label=unit_label)
                    ProductWoodOption.objects.create(
                        product=scheite_product,
                        essence=essence_obj,
                        length=length_obj,
                        unit=unit_obj,
                        price=round(base_price * factor, 2),
                        stock=stock,
                        sort_order=sort_order,
                    )
                    sort_order += 1
        pellets_product, created = Product.objects.get_or_create(
            slug="nadelholz-pellets-15kg",
            defaults=dict(
                name="Nadelholz-Pellets",
                category=pellets,
                format_label="Sack à 15 kg",
                humidity="< 10 % Feuchtigkeit",
                price=6.2,
                unit="/ Sack",
                image_url="https://images.unsplash.com/photo-1724931498964-a1f392ba9ace?fm=jpg&q=80&w=800&auto=format&fit=crop",
                badge="DINplus-zertifiziert",
                description="100 % Nadelholz-Pellets mit niedrigem Aschegehalt, kompatibel mit allen Pelletöfen und -heizungen.",
                long_description="\n".join([
                    "Hergestellt aus komprimiertem Nadelholzsägemehl und -spänen ohne Zusatzstoffe oder chemische Bindemittel, bieten unsere Pellets eine hohe Energieeffizienz und einen sehr niedrigen Restaschegehalt, was den Wartungsaufwand für Ihr Gerät reduziert.",
                    "Jeder Sack ist luftdicht verpackt, um den Feuchtigkeitsgehalt unter 10 % zu halten — Garant für eine saubere Verbrennung und eine gleichbleibende Leistung, Sack für Sack.",
                    "Kompatibel mit allen gängigen Pelletöfen und -heizungen, eignen sie sich sowohl als Zusatz- als auch als Hauptheizung.",
                ]),
                highlights="\n".join([
                    "DINplus-zertifiziert — garantierte Qualität",
                    "Aschegehalt < 0,5 %",
                    "Luftdichte Säcke, Feuchtigkeit < 10 %",
                    "Kompatibel mit allen Pelletöfen und -heizungen",
                ]),
                stock="in_stock",
                delivery_estimate="Geliefert in 5-7 Tagen",
            ),
        )
        if created:
            pellets_product.variants.create(label="1 Sack (15 kg)", price=6.2, unit="Sack", sort_order=0)
            pellets_product.variants.create(label="65 Säcke (975 kg)", price=349, unit="Palette", sort_order=1)

        palette_product, created = Product.objects.get_or_create(
            slug="palette-pellets-975kg",
            defaults=dict(
                name="Pellet-Palette",
                category=pellets,
                format_label="65 Säcke à 15 kg (975 kg)",
                humidity="< 10 % Feuchtigkeit",
                price=349,
                unit="/ Palette",
                image_url="https://images.unsplash.com/photo-1724931498964-a1f392ba9ace?fm=jpg&q=80&w=800&auto=format&fit=crop",
                description="Direktlieferung auf eingehauster Palette, die wirtschaftliche Lösung für den ganzen Winter.",
                long_description="\n".join([
                    "Die komplette Palette umfasst 65 Säcke à 15 kg Nadelholz-Pellets, mit Originalverpackung direkt zu Ihnen geliefert, auf Pfand- oder Einwegpalette je nach Ihrer Wahl bei der Bestellung.",
                    "Dies ist die wirtschaftlichste Lösung pro Kilo für einen Haushalt, der sich hauptsächlich mit Pellets während der gesamten Heizsaison heizt, mit nur einem zu organisierenden Lieferpunkt.",
                    "Planen Sie einen trockenen, feuchtigkeitsgeschützten Lagerplatz ein, um die Verbrennungseigenschaften des Produkts bis zur vollständigen Nutzung zu bewahren.",
                ]),
                highlights="\n".join([
                    "975 kg auf einmal geliefert",
                    "Bester Preis pro Kilo",
                    "Original-Schutzhülle",
                    "Ideal, um einen ganzen Winter abzudecken",
                ]),
                stock="in_stock",
                delivery_estimate="Geliefert in 5-7 Tagen",
            ),
        )
        anzuender_product, created = Product.objects.get_or_create(
            slug="natuerlicher-anzuender",
            defaults=dict(
                name="Natürliche Anzünder",
                category=anzuender,
                format_label="Schachtel mit 100 Stück",
                humidity="—",
                price=8.5,
                unit="/ Schachtel",
                image_url="https://images.unsplash.com/photo-1761421435420-30193298a449?fm=jpg&q=80&w=800&auto=format&fit=crop",
                description="Holzfasern und Pflanzenwachs, ohne Geruch oder giftigen Rauch, für ein schnelles und sicheres Anzünden.",
                long_description="\n".join([
                    "Unsere Anzünder bestehen ausschliesslich aus natürlichen, mit Pflanzenwachs getränkten Holzfasern, entzünden sich innerhalb weniger Sekunden und brennen lange genug, um Ihre Scheite oder Pellets zuverlässig zu entzünden.",
                    "Ohne Paraffin oder Erdöllösungsmittel geben sie weder unangenehmen Geruch noch giftigen Rauch ab und eignen sich sowohl für Kamine und Holzöfen als auch für Grills.",
                    "Jede Schachtel enthält 100 einzelne Stück, die sich leicht nach der Grösse Ihrer Feuerstelle dosieren lassen.",
                ]),
                highlights="\n".join([
                    "100 % Holzfasern und Pflanzenwachs",
                    "Ohne Paraffin oder Erdöllösungsmittel",
                    "Entzündet in wenigen Sekunden",
                    "Schachtel mit 100 Stück",
                ]),
                stock="in_stock",
                delivery_estimate="Geliefert in 5-7 Tagen",
            ),
        )
        for i, (q, a) in enumerate(DEFAULT_FAQ):
            FaqItem.objects.get_or_create(question=q, defaults=dict(answer=a, sort_order=i))

        for name, location, rating, text in SHOP_REVIEWS:
            Review.objects.get_or_create(
                product=None,
                author_name=name,
                defaults={"author_location": location, "rating": rating, "text": text},
            )

        self.stdout.write(self.style.SUCCESS("Katalog erfolgreich initialisiert."))

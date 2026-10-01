import io

from django.conf import settings
from django.utils import timezone
from reportlab.graphics.shapes import Circle, Drawing, Line, Rect
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.platypus import (
    Image,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from xml.sax.saxutils import escape

from payments.models import BankTransferSettings
from payments.qrbill_utils import build_qr_bill_image
from siteconfig.models import SiteSettings, format_money

# Charte Numérique Photo (voir frontend/src/app/globals.css).
INK = colors.HexColor("#111111")
MUTED = colors.HexColor("#6B6B6B")
LINE = colors.HexColor("#E8E5DE")
CREAM = colors.HexColor("#F4F0E8")
ACCENT = colors.HexColor("#D7FF3F")


def _logo_drawing(size=14 * mm):
    """Aperture-style mark echoing the site's logo (frontend/src/components/Logo.tsx)."""
    d = Drawing(size, size)
    d.add(Rect(0, 0, size, size, fillColor=INK, strokeColor=None))
    cx = cy = size / 2
    d.add(Circle(cx, cy, size * 0.30, fillColor=None, strokeColor=colors.white, strokeWidth=1.4))
    d.add(Circle(cx, cy, size * 0.12, fillColor=ACCENT, strokeColor=None))
    return d


def _styles():
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle(
            "ReceiptTitle", parent=base["Heading1"], fontSize=16, textColor=INK, spaceAfter=0, leading=18,
        ),
        "subtitle": ParagraphStyle(
            "ReceiptSubtitle", parent=base["Normal"], fontSize=9, textColor=MUTED, leading=13,
        ),
        "h2": ParagraphStyle(
            "ReceiptH2", parent=base["Heading2"], fontSize=10.5, textColor=INK, spaceBefore=10, spaceAfter=4,
        ),
        "body": ParagraphStyle(
            "ReceiptBody", parent=base["Normal"], fontSize=9.5, textColor=INK, leading=14,
        ),
        "small": ParagraphStyle(
            "ReceiptSmall", parent=base["Normal"], fontSize=8.5, textColor=MUTED, leading=12,
        ),
        "notice": ParagraphStyle(
            "ReceiptNotice",
            parent=base["Normal"],
            fontSize=9.5,
            textColor=INK,
            leading=14,
            backColor=CREAM,
            borderColor=CREAM,
            borderWidth=1,
            borderPadding=8,
        ),
    }


def build_order_receipt_pdf(order) -> bytes:
    """Builds a PDF order receipt/confirmation. NOT an invoice — it is a
    payment-pending confirmation, since the shop uses bank-transfer payment
    and the order is only final once funds are received."""
    styles = _styles()
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        title=f"Commande {order.reference}",
    )

    elements = []

    header_table = Table(
        [
            [
                _logo_drawing(),
                Paragraph(escape(settings.SHOP_NAME.upper()), styles["title"]),
                Paragraph(
                    f"Récapitulatif de commande<br/>"
                    f"Référence : <b>{escape(order.reference)}</b><br/>"
                    f"Émis le {timezone.localtime(order.created_at).strftime('%d.%m.%Y à %H:%M')}",
                    styles["subtitle"],
                ),
            ]
        ],
        colWidths=[20 * mm, 70 * mm, 84 * mm],
    )
    header_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (2, 0), (2, 0), "RIGHT"),
            ]
        )
    )
    elements.append(header_table)
    elements.append(Spacer(1, 4 * mm))

    rule = Drawing(174 * mm, 3)
    rule.add(Line(0, 1.5, 174 * mm, 1.5, strokeColor=ACCENT, strokeWidth=3))
    elements.append(rule)
    elements.append(Spacer(1, 6 * mm))

    elements.append(
        Paragraph(
            "<b>Important —</b> ce document confirme l'enregistrement de votre commande. Il ne "
            "constitue pas une facture acquittée : la commande n'est <b>définitivement confirmée "
            "qu'à réception de votre virement</b>. Vous recevrez un e-mail de confirmation dès que "
            "le paiement nous sera parvenu.",
            styles["notice"],
        )
    )
    elements.append(Spacer(1, 6 * mm))

    info_table = Table(
        [
            [
                Paragraph("<b>Client</b>", styles["body"]),
                Paragraph("<b>Livraison</b>", styles["body"]),
            ],
            [
                Paragraph(
                    f"{escape(order.customer_name)}<br/>"
                    f"{escape(order.customer_email)}<br/>"
                    f"{escape(order.customer_phone or '—')}",
                    styles["body"],
                ),
                Paragraph(
                    f"{escape(order.shipping_address)}<br/>"
                    f"{escape(order.shipping_postal_code)} {escape(order.shipping_city)}",
                    styles["body"],
                ),
            ],
        ],
        colWidths=[87 * mm, 87 * mm],
    )
    info_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("BOTTOMPADDING", (0, 0), (-1, 0), 4),
            ]
        )
    )
    elements.append(info_table)
    elements.append(Spacer(1, 6 * mm))

    elements.append(Paragraph("Détail de la commande", styles["h2"]))

    rows = [["Produit", "Qté", "Prix unitaire", "Total"]]
    for item in order.items.all():
        label = escape(item.product_name)
        if item.variant_label:
            label += f" — {escape(item.variant_label)}"
        rows.append(
            [
                Paragraph(label, styles["body"]),
                str(item.quantity),
                format_money(item.unit_price, order.currency),
                format_money(item.line_total, order.currency),
            ]
        )
    rows.append(["", "", "Sous-total", format_money(order.subtotal, order.currency)])
    rows.append([
        "", "", "Livraison",
        "Offerte" if order.shipping_fee == 0 else format_money(order.shipping_fee, order.currency),
    ])
    rows.append(["", "", "Montant à payer", format_money(order.total, order.currency)])

    items_table = Table(rows, colWidths=[90 * mm, 15 * mm, 34 * mm, 35 * mm])
    items_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), INK),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTSIZE", (0, 0), (-1, 0), 9),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LINEBELOW", (0, 1), (-1, -4), 0.5, LINE),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LINEABOVE", (2, -1), (-1, -1), 1.2, INK),
                ("FONTNAME", (2, -1), (-1, -1), "Helvetica-Bold"),
                ("TEXTCOLOR", (2, -1), (-1, -1), INK),
                ("FONTSIZE", (2, -1), (-1, -1), 11),
            ]
        )
    )
    elements.append(items_table)
    elements.append(Spacer(1, 8 * mm))

    settings_obj = BankTransferSettings.load()
    elements.append(Paragraph(f"Paiement — {escape(settings_obj.title)}", styles["h2"]))
    payment_lines = [escape(settings_obj.instructions)]
    if settings_obj.account_holder:
        payment_lines.append(f"Titulaire du compte : {escape(settings_obj.account_holder)}")
    if settings_obj.iban:
        payment_lines.append(f"IBAN : {escape(settings_obj.iban)}")
    if settings_obj.bic:
        payment_lines.append(f"BIC : {escape(settings_obj.bic)}")
    if settings_obj.bank_name:
        payment_lines.append(f"Banque : {escape(settings_obj.bank_name)}")
    payment_lines.append(f"Merci d'indiquer la référence <b>{escape(order.reference)}</b> comme motif du virement.")

    qr_image_buffer = build_qr_bill_image(settings_obj, order.total, order.reference, order.currency)
    if qr_image_buffer is not None:
        payment_table = Table(
            [
                [
                    Paragraph("<br/>".join(payment_lines), styles["body"]),
                    Image(qr_image_buffer, width=35 * mm, height=35 * mm),
                ]
            ],
            colWidths=[124 * mm, 40 * mm],
        )
        payment_table.setStyle(
            TableStyle(
                [
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                ]
            )
        )
        elements.append(payment_table)
        elements.append(Spacer(1, 2 * mm))
        elements.append(
            Paragraph(
                "Scannez le QR-code avec votre application bancaire pour préremplir le paiement.",
                styles["small"],
            )
        )
    else:
        elements.append(Paragraph("<br/>".join(payment_lines), styles["body"]))

    if order.notes:
        elements.append(Spacer(1, 6 * mm))
        elements.append(Paragraph("Remarque", styles["h2"]))
        elements.append(Paragraph(escape(order.notes), styles["body"]))

    footer_lines = [escape(line) for line in SiteSettings.load().identity_lines()]
    footer_lines.append("Document généré automatiquement — ne constitue pas une facture acquittée.")

    elements.append(Spacer(1, 10 * mm))
    elements.append(Paragraph("<br/>".join(footer_lines), styles["small"]))

    doc.build(elements)
    return buffer.getvalue()

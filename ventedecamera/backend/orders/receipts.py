import io

from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase.pdfmetrics import stringWidth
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

# Charte PLAYER ONE — tokens du site (frontend/src/app/globals.css, @theme).
DARK = colors.HexColor("#101114")        # --color-ink-deep : bandeaux sombres
NAVY = colors.HexColor("#141829")        # fond du LogoMark (Logo.tsx / icon.svg)
ACCENT = colors.HexColor("#D7853F")      # --color-accent (bronze)
ACCENT_SOFT = colors.HexColor("#F8EFE4")  # teinte accent très claire (bandeau notice)
RED = colors.HexColor("#D83230")         # détails rouge du LogoMark
BODY_INK = colors.HexColor("#1B1D22")    # texte du corps (page claire, imprimable)
MUTED = colors.HexColor("#6B6B6B")
MUTED_DARK = colors.HexColor("#A5A29A")  # --color-muted (sur fond sombre)
LINE = colors.HexColor("#E4E1DA")

_HEADER_H = 36 * mm   # bandeau sombre en haut de page
_FOOTER_H = 24 * mm   # bandeau sombre en bas de page
_MARGIN = 18 * mm


def _draw_controller_mark(canvas, x, y_top, box):
    """Redraws the site logo (frontend/src/app/icon.svg, viewBox 0 0 32 32) as
    vectors: navy square, white controller outline, red D-pad / button."""
    s = box / 32.0
    y_bottom = y_top - box

    def X(v):
        return x + v * s

    def Y(v):
        return y_bottom + (32 - v) * s

    canvas.saveState()
    canvas.setFillColor(NAVY)
    canvas.setStrokeColor(colors.Color(1, 1, 1, alpha=0.25))
    canvas.setLineWidth(0.6)
    canvas.rect(x, y_bottom, box, box, stroke=1, fill=1)

    # Contour de la manette : M8 10h16l4 12-3 2-5-5h-8l-5 5-3-2z
    canvas.setStrokeColor(colors.white)
    canvas.setLineWidth(1.5 * s)
    path = canvas.beginPath()
    path.moveTo(X(8), Y(10))
    path.lineTo(X(24), Y(10))
    path.lineTo(X(28), Y(22))
    path.lineTo(X(25), Y(24))
    path.lineTo(X(20), Y(19))
    path.lineTo(X(12), Y(19))
    path.lineTo(X(7), Y(24))
    path.lineTo(X(4), Y(22))
    path.close()
    canvas.drawPath(path, fill=0, stroke=1)

    # Croix directionnelle + bouton : M9 14h6m-3-3v6m8-3h3
    canvas.setStrokeColor(RED)
    canvas.setLineWidth(2 * s)
    canvas.line(X(9), Y(14), X(15), Y(14))
    canvas.line(X(12), Y(11), X(12), Y(17))
    canvas.line(X(19), Y(14), X(22), Y(14))
    canvas.restoreState()


def _draw_wordmark(canvas, x, y, size=16, char_space=1.5):
    """PLAYER ONE — 'PLAYER' blanc, 'ONE' en accent, suivi du site."""
    w = stringWidth("PLAYER ", "Helvetica-Bold", size) + char_space * len("PLAYER ")
    text = canvas.beginText(x, y)
    text.setFont("Helvetica-Bold", size)
    text.setCharSpace(char_space)
    text.setFillColor(colors.white)
    text.textOut("PLAYER ")
    text.setFillColor(ACCENT)
    text.textOut("ONE")
    canvas.drawText(text)
    return w + stringWidth("ONE", "Helvetica-Bold", size) + char_space * 3


def _header(canvas, doc):
    w, h = A4
    canvas.saveState()
    canvas.setFillColor(DARK)
    canvas.rect(0, h - _HEADER_H, w, _HEADER_H, stroke=0, fill=1)

    box = 13 * mm
    _draw_controller_mark(canvas, _MARGIN, h - 11.5 * mm, box)
    _draw_wordmark(canvas, _MARGIN + box + 5 * mm, h - 24.5 * mm)

    # Bloc méta à droite, dans le bandeau.
    title = "RÉCAPITULATIF DE COMMANDE"
    title_w = stringWidth(title, "Helvetica-Bold", 10.5) + 0.7 * (len(title) - 1)
    text = canvas.beginText(w - _MARGIN - title_w, h - 13 * mm)
    text.setFont("Helvetica-Bold", 10.5)
    text.setCharSpace(0.7)
    text.setFillColor(colors.white)
    text.textOut(title)
    canvas.drawText(text)
    canvas.setFont("Helvetica", 9)
    ref = order_ref(doc)
    ref_w = stringWidth(ref, "Helvetica-Bold", 9)
    canvas.setFillColor(MUTED_DARK)
    canvas.drawRightString(w - _MARGIN - ref_w, h - 19 * mm, "Référence : ")
    canvas.setFillColor(ACCENT)
    canvas.setFont("Helvetica-Bold", 9)
    canvas.drawRightString(w - _MARGIN, h - 19 * mm, ref)
    canvas.setFillColor(MUTED_DARK)
    canvas.setFont("Helvetica", 9)
    canvas.drawRightString(
        w - _MARGIN, h - 24 * mm, f"Émis le {order_date(doc)}"
    )
    canvas.restoreState()


def _footer(canvas, doc):
    w, h = A4
    canvas.saveState()
    canvas.setFillColor(DARK)
    canvas.rect(0, 0, w, _FOOTER_H, stroke=0, fill=1)
    canvas.setFillColor(ACCENT)
    canvas.rect(0, _FOOTER_H, w, 1.2, stroke=0, fill=1)

    settings_obj = SiteSettings.load()
    lines = settings_obj.identity_lines()
    canvas.setFont("Helvetica", 7.8)
    canvas.setFillColor(colors.Color(1, 1, 1, alpha=0.72))
    y = _FOOTER_H - 8 * mm
    for line in lines[:3]:
        canvas.drawString(_MARGIN, y, line)
        y -= 4.4 * mm
    canvas.setFillColor(colors.Color(1, 1, 1, alpha=0.45))
    canvas.drawString(
        _MARGIN, y, "Document généré automatiquement — ne constitue pas une facture acquittée."
    )

    _draw_controller_mark(canvas, w - _MARGIN - 9 * mm, _FOOTER_H - 6.5 * mm, 9 * mm)
    _draw_wordmark(canvas, w - _MARGIN - 42 * mm, _FOOTER_H - 13 * mm, size=9, char_space=0.9)
    canvas.restoreState()


def order_ref(doc):
    return getattr(doc, "_po_ref", "")


def order_date(doc):
    return getattr(doc, "_po_date", "")


def _styles():
    base = getSampleStyleSheet()
    return {
        "notice": ParagraphStyle(
            "ReceiptNotice",
            parent=base["Normal"],
            fontSize=9.5,
            textColor=BODY_INK,
            leading=14,
        ),
        "h2": ParagraphStyle(
            "ReceiptH2",
            parent=base["Heading2"],
            fontSize=10.5,
            textColor=BODY_INK,
            spaceBefore=0,
            spaceAfter=0,
        ),
        "body": ParagraphStyle(
            "ReceiptBody", parent=base["Normal"], fontSize=9.5, textColor=BODY_INK, leading=14
        ),
        "body_white": ParagraphStyle(
            "ReceiptBodyWhite",
            parent=base["Normal"],
            fontSize=9,
            textColor=colors.white,
            leading=12.5,
        ),
        "small": ParagraphStyle(
            "ReceiptSmall", parent=base["Normal"], fontSize=8.5, textColor=MUTED, leading=12
        ),
        "th": ParagraphStyle(
            "ReceiptTh", parent=base["Normal"], fontSize=9, textColor=colors.white, leading=12
        ),
    }


def _eyebrow(text):
    """Section label: accent square + uppercase title, like the site's eyebrows."""
    square = Table([[""]], colWidths=[2.6 * mm], rowHeights=[2.6 * mm])
    square.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), ACCENT)]))
    t = Table(
        [[square, Paragraph(f"<b>{escape(text.upper())}</b>", _styles()["h2"])]],
        colWidths=[6 * mm, 160 * mm],
    )
    t.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("LEFTPADDING", (1, 0), (1, 0), 3),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    return t


def build_order_receipt_pdf(order) -> bytes:
    """Builds a PDF order receipt/confirmation in the PLAYER ONE look. NOT an
    invoice — it is a payment-pending confirmation, since the shop uses
    bank-transfer payment and the order is only final once funds are received."""
    styles = _styles()
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        topMargin=_HEADER_H + 10 * mm,
        bottomMargin=_FOOTER_H + 9 * mm,
        leftMargin=_MARGIN,
        rightMargin=_MARGIN,
        title=f"Commande {order.reference}",
    )
    # Données du bandeau, lues par les callbacks de page.
    doc._po_ref = order.reference
    doc._po_date = timezone.localtime(order.created_at).strftime("%d.%m.%Y à %H:%M")

    elements = []

    notice = Table(
        [[Paragraph(
            "<b>Important —</b> ce document confirme l'enregistrement de votre commande. Il ne "
            "constitue pas une facture acquittée : la commande n'est <b>définitivement confirmée "
            "qu'à réception de votre virement</b>. Vous recevrez un e-mail de confirmation dès que "
            "le paiement nous sera parvenu.",
            styles["notice"],
        )]],
        colWidths=[174 * mm],
    )
    notice.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), ACCENT_SOFT),
                ("LINEBEFORE", (0, 0), (0, -1), 2.5, ACCENT),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    elements.append(notice)
    elements.append(Spacer(1, 7 * mm))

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
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    elements.append(info_table)
    elements.append(Spacer(1, 7 * mm))

    elements.append(_eyebrow("Détail de la commande"))
    elements.append(Spacer(1, 3 * mm))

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
                ("BACKGROUND", (0, 0), (-1, 0), DARK),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTSIZE", (0, 0), (-1, 0), 9),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LINEBELOW", (0, 1), (-1, -2), 0.5, LINE),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                # Ligne "Montant à payer" : plein accent, texte sombre — comme les CTA du site.
                ("BACKGROUND", (0, -1), (-1, -1), ACCENT),
                ("LINEBELOW", (0, -2), (-1, -2), 0.5, LINE),
                ("FONTNAME", (2, -1), (-1, -1), "Helvetica-Bold"),
                ("TEXTCOLOR", (2, -1), (-1, -1), DARK),
                ("TEXTCOLOR", (0, -1), (1, -1), DARK),
                ("FONTSIZE", (2, -1), (-1, -1), 11),
            ]
        )
    )
    elements.append(items_table)
    elements.append(Spacer(1, 9 * mm))

    settings_obj = BankTransferSettings.load()
    elements.append(_eyebrow(f"Paiement — {settings_obj.title}"))
    elements.append(Spacer(1, 3 * mm))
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
                    ("LEFTPADDING", (0, 0), (-1, -1), 0),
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
        elements.append(Spacer(1, 7 * mm))
        elements.append(_eyebrow("Remarque"))
        elements.append(Spacer(1, 2 * mm))
        elements.append(Paragraph(escape(order.notes), styles["body"]))

    def _page(cv, d):
        _header(cv, d)
        _footer(cv, d)

    doc.build(elements, onFirstPage=_page, onLaterPages=_page)
    return buffer.getvalue()

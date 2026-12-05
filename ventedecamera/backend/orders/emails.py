import logging
from email.mime.image import MIMEImage

from django.conf import settings
from django.core.mail import EmailMultiAlternatives, send_mail
from django.utils import timezone
from django.utils.html import escape

from payments.models import BankTransferSettings
from payments.qrbill_utils import build_qr_bill_image
from siteconfig.models import SiteSettings, format_money

from .receipts import build_order_receipt_pdf

logger = logging.getLogger(__name__)

# Charte PLAYER ONE (voir frontend/src/app/globals.css).
INK = "#111111"
MUTED = "#6B6B6B"
LINE = "#E8E5DE"
CREAM = "#F4F0E8"
ACCENT = "#D7FF3F"


def _money(order, value):
    return format_money(value, order.currency)


def _order_datetime(order):
    return timezone.localtime(order.created_at).strftime("%d.%m.%Y à %H:%M")


def _shop_footer_lines():
    """Identity lines printed at the bottom of every e-mail — edited in the admin
    (« Coordonnées et devise »), only the values actually filled in are shown."""
    return SiteSettings.load().identity_lines()


def _items_rows_html(order):
    rows = ""
    for item in order.items.all():
        label = escape(item.product_name)
        if item.variant_label:
            label += f'<br><span style="color:{MUTED};font-size:12px;">{escape(item.variant_label)}</span>'
        rows += f"""
        <tr>
          <td style="padding:12px 8px;border-bottom:1px solid {LINE};font-size:13px;color:{INK};">{label}</td>
          <td style="padding:12px 8px;border-bottom:1px solid {LINE};font-size:13px;color:{MUTED};text-align:center;">{item.quantity}</td>
          <td style="padding:12px 8px;border-bottom:1px solid {LINE};font-size:13px;color:{MUTED};text-align:right;">{_money(order, item.unit_price)}</td>
          <td style="padding:12px 8px;border-bottom:1px solid {LINE};font-size:13px;color:{INK};text-align:right;font-weight:600;">{_money(order, item.line_total)}</td>
        </tr>"""
    return rows


def _items_lines_text(order):
    lines = []
    for item in order.items.all():
        label = item.product_name
        if item.variant_label:
            label += f" ({item.variant_label})"
        lines.append(f"  - {item.quantity} x {label} — {_money(order, item.unit_price)}/pce = {_money(order, item.line_total)}")
    return "\n".join(lines)


def _email_shell(preheader, header_label, header_title, body_html):
    """Shared HTML wrapper matching the shop's branding (see receipts.py for the PDF equivalent)."""
    footer = "<br>".join(escape(line) for line in _shop_footer_lines())
    return f"""\
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background-color:{CREAM};font-family:Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">{escape(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:{CREAM};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid {LINE};">
          <tr>
            <td style="background-color:{INK};padding:24px 28px;border-bottom:4px solid {ACCENT};">
              <div style="font-size:11px;font-weight:700;letter-spacing:2px;color:{ACCENT};text-transform:uppercase;">{escape(header_label)}</div>
              <div style="font-size:22px;font-weight:700;color:#ffffff;margin-top:6px;letter-spacing:-0.3px;">{escape(header_title)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              {body_html}
            </td>
          </tr>
          <tr>
            <td style="background-color:{CREAM};padding:16px 28px;border-top:1px solid {LINE};">
              <p style="margin:0;font-size:11px;line-height:1.6;color:{MUTED};">{footer}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def _totals_table_html(order, shipping_label):
    th = f"padding:8px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#ffffff;background-color:{INK};"
    return f"""
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:4px;">
      <thead>
        <tr>
          <th align="left" style="{th}">Produit</th>
          <th align="center" style="{th}">Qté</th>
          <th align="right" style="{th}">Prix</th>
          <th align="right" style="{th}">Total</th>
        </tr>
      </thead>
      <tbody>
        {_items_rows_html(order)}
      </tbody>
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:6px;">
      <tr>
        <td style="padding:4px 8px;font-size:13px;color:{MUTED};" align="right" colspan="3">Sous-total</td>
        <td style="padding:4px 8px;font-size:13px;color:{INK};" align="right">{_money(order, order.subtotal)}</td>
      </tr>
      <tr>
        <td style="padding:4px 8px;font-size:13px;color:{MUTED};" align="right" colspan="3">Livraison</td>
        <td style="padding:4px 8px;font-size:13px;color:{INK};" align="right">{shipping_label}</td>
      </tr>
      <tr>
        <td style="padding:10px 8px;font-size:15px;font-weight:700;color:{INK};border-top:2px solid {INK};" align="right" colspan="3">Total</td>
        <td style="padding:10px 8px;font-size:15px;font-weight:700;color:{INK};border-top:2px solid {INK};" align="right">{_money(order, order.total)}</td>
      </tr>
    </table>"""


def send_order_confirmation_emails(order):
    """Send the bank-transfer instructions to the customer and a notification to the shop admin."""
    settings_obj = BankTransferSettings.load()
    shop = SiteSettings.load().display_name

    shipping_label = "Offerte" if order.shipping_fee == 0 else _money(order, order.shipping_fee)
    shipping_line = (
        "Livraison offerte" if order.shipping_fee == 0 else f"Livraison : {_money(order, order.shipping_fee)}"
    )

    # --- Customer email -------------------------------------------------
    customer_subject = f"Confirmation de votre commande {order.reference} — {shop}"

    customer_body = (
        f"Bonjour {order.customer_name},\n\n"
        f"Merci pour votre commande {order.reference}.\n\n"
        f"Votre commande :\n"
        f"{_items_lines_text(order)}\n\n"
        f"Sous-total : {_money(order, order.subtotal)}\n"
        f"{shipping_line}\n"
        f"Total : {_money(order, order.total)}\n\n"
        f"{settings_obj.instructions}\n\n"
    )
    if settings_obj.iban:
        for label, value in (
            ("Titulaire du compte", settings_obj.account_holder),
            ("IBAN", settings_obj.iban),
            ("BIC", settings_obj.bic),
            ("Banque", settings_obj.bank_name),
        ):
            if value:
                customer_body += f"{label} : {value}\n"
        customer_body += (
            f"\nMerci d'indiquer la référence {order.reference} comme motif de votre virement.\n"
        )
    customer_body += (
        "\nVous trouverez en pièce jointe le récapitulatif de votre commande (PDF). "
        "Ce document est émis sous réserve de paiement : votre commande n'est définitivement "
        "confirmée qu'à réception de votre virement.\n"
    )

    try:
        qr_buffer = build_qr_bill_image(settings_obj, order.total, order.reference, order.currency)
    except Exception:
        logger.exception("Failed to generate QR-bill image for order %s", order.reference)
        qr_buffer = None

    payment_rows = ""
    if settings_obj.iban:
        bank_rows = "".join(
            f'<tr><td style="padding:3px 0;font-size:13px;color:{MUTED};">{label}</td>'
            f'<td style="padding:3px 0;font-size:13px;color:{INK};text-align:right;font-weight:600;">{escape(value)}</td></tr>'
            for label, value in (
                ("Titulaire du compte", settings_obj.account_holder),
                ("IBAN", settings_obj.iban),
                ("BIC", settings_obj.bic),
                ("Banque", settings_obj.bank_name),
            )
            if value
        )
        bank_details = f"""
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
          {bank_rows}
        </table>
        <p style="margin:10px 0 0;font-size:13px;color:{MUTED};">Merci d'indiquer la référence <strong style="color:{INK};">{escape(order.reference)}</strong> comme motif de votre virement.</p>"""

        if qr_buffer is not None:
            payment_rows = f"""
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
          <tr>
            <td style="vertical-align:top;width:62%;">{bank_details}</td>
            <td style="vertical-align:top;width:38%;text-align:center;padding-left:12px;">
              <img src="cid:qr_bill_code" width="140" height="140" alt="QR-code de paiement" style="display:block;margin:0 auto;border:1px solid {LINE};">
              <p style="margin:6px 0 0;font-size:11px;line-height:1.4;color:{MUTED};">Scannez-le avec votre application bancaire pour préremplir le paiement.</p>
            </td>
          </tr>
        </table>"""
        else:
            payment_rows = bank_details

    customer_html_body = f"""
      <p style="margin:0 0 14px;font-size:15px;color:{INK};">Bonjour {escape(order.customer_name)},</p>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:{MUTED};">
        Merci pour votre commande <strong style="color:{INK};">{escape(order.reference)}</strong> du {_order_datetime(order)}.
        Vous en trouverez le récapitulatif ci-dessous.
      </p>
      <div style="background-color:{CREAM};border-left:4px solid {ACCENT};padding:12px 14px;margin-bottom:22px;">
        <p style="margin:0;font-size:13px;line-height:1.6;color:{INK};">
          <strong>Important —</strong> votre commande n'est définitivement confirmée qu'à réception de votre virement.
          Vous recevrez un e-mail de confirmation dès que le paiement nous sera parvenu.
        </p>
      </div>
      <h2 style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:{INK};margin:0 0 8px;">Détail de la commande</h2>
      {_totals_table_html(order, shipping_label)}
      <h2 style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:{INK};margin:26px 0 8px;">Paiement — {escape(settings_obj.title)}</h2>
      <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:{MUTED};">{escape(settings_obj.instructions)}</p>
      {payment_rows}
      <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:{MUTED};">
        Le récapitulatif de votre commande est joint à cet e-mail au format PDF.
      </p>
    """
    customer_html = _email_shell(
        preheader=f"Votre commande {order.reference} — total {_money(order, order.total)}",
        header_label=shop,
        header_title="Confirmation de commande",
        body_html=customer_html_body,
    )

    customer_email = EmailMultiAlternatives(
        subject=customer_subject,
        body=customer_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[order.customer_email],
        reply_to=[SiteSettings.load().email or settings.ADMIN_NOTIFICATION_EMAIL],
    )
    customer_email.attach_alternative(customer_html, "text/html")
    if qr_buffer is not None:
        customer_email.mixed_subtype = "related"
        qr_image = MIMEImage(qr_buffer.getvalue())
        qr_image.add_header("Content-ID", "<qr_bill_code>")
        qr_image.add_header("Content-Disposition", "inline", filename="qr-facture.png")
        customer_email.attach(qr_image)
    try:
        pdf_bytes = build_order_receipt_pdf(order)
        customer_email.attach(
            f"confirmation-commande-{order.reference}.pdf", pdf_bytes, "application/pdf"
        )
    except Exception:
        logger.exception("Failed to generate PDF receipt for order %s", order.reference)
    try:
        customer_email.send(fail_silently=False)
    except Exception:
        logger.exception("Failed to send customer confirmation email for order %s", order.reference)

    # --- Admin notification ---------------------------------------------
    admin_url = f"{settings.BACKEND_URL.rstrip('/')}/admin/orders/order/{order.pk}/change/"
    admin_subject = f"Nouvelle commande {order.reference} — {order.customer_name} — {_money(order, order.total)}"

    admin_body = (
        f"Nouvelle commande reçue.\n\n"
        f"Référence : {order.reference}\n"
        f"Date : {_order_datetime(order)}\n\n"
        f"Client : {order.customer_name}\n"
        f"E-mail : {order.customer_email}\n"
        f"Téléphone : {order.customer_phone or '—'}\n"
        f"Adresse de livraison : {order.shipping_address}, {order.shipping_postal_code} {order.shipping_city}\n\n"
        f"Produits commandés :\n"
        f"{_items_lines_text(order)}\n\n"
        f"Sous-total : {_money(order, order.subtotal)}\n"
        f"{shipping_line}\n"
        f"Total : {_money(order, order.total)}\n"
        f"Mode de paiement : {order.payment_method}\n"
    )
    if order.notes:
        admin_body += f"\nRemarque du client :\n{order.notes}\n"
    admin_body += f"\nOuvrir la commande dans l'admin : {admin_url}\n"

    phone_row = ""
    if order.customer_phone:
        phone_row = f"""<tr><td style="padding:3px 0;font-size:13px;color:{MUTED};">Téléphone</td><td style="padding:3px 0;font-size:13px;text-align:right;"><a href="tel:{escape(order.customer_phone)}" style="color:{INK};font-weight:600;">{escape(order.customer_phone)}</a></td></tr>"""

    notes_block = ""
    if order.notes:
        notes_block = f"""
      <h2 style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:{INK};margin:22px 0 8px;">Remarque du client</h2>
      <p style="margin:0;font-size:13px;line-height:1.6;color:{INK};background-color:{CREAM};padding:10px 12px;">{escape(order.notes)}</p>"""

    admin_html_body = f"""
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:{MUTED};">
        Une nouvelle commande a été passée le {_order_datetime(order)}. Toutes les informations
        pour contacter le client figurent ci-dessous.
      </p>
      <h2 style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:{INK};margin:0 0 8px;">Client</h2>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:18px;">
        <tr><td style="padding:3px 0;font-size:13px;color:{MUTED};">Nom</td><td style="padding:3px 0;font-size:13px;color:{INK};text-align:right;font-weight:600;">{escape(order.customer_name)}</td></tr>
        <tr><td style="padding:3px 0;font-size:13px;color:{MUTED};">E-mail</td><td style="padding:3px 0;font-size:13px;text-align:right;"><a href="mailto:{escape(order.customer_email)}" style="color:{INK};font-weight:600;">{escape(order.customer_email)}</a></td></tr>
        {phone_row}
        <tr><td style="padding:3px 0;font-size:13px;color:{MUTED};vertical-align:top;">Livraison</td><td style="padding:3px 0;font-size:13px;color:{INK};text-align:right;">{escape(order.shipping_address)}<br>{escape(order.shipping_postal_code)} {escape(order.shipping_city)}</td></tr>
      </table>
      <h2 style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:{INK};margin:0 0 8px;">Produits — référence {escape(order.reference)}</h2>
      {_totals_table_html(order, shipping_label)}
      {notes_block}
      <div style="margin-top:26px;text-align:center;">
        <a href="{escape(admin_url)}" style="display:inline-block;background-color:{ACCENT};color:{INK};text-decoration:none;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:14px 26px;">Ouvrir la commande</a>
      </div>
    """
    admin_html = _email_shell(
        preheader=f"{order.customer_name} — {_money(order, order.total)} — {order.reference}",
        header_label=f"{shop} — Admin",
        header_title="Nouvelle commande reçue",
        body_html=admin_html_body,
    )

    admin_email = EmailMultiAlternatives(
        subject=admin_subject,
        body=admin_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[settings.ADMIN_NOTIFICATION_EMAIL],
        reply_to=[order.customer_email],
    )
    admin_email.attach_alternative(admin_html, "text/html")
    try:
        admin_email.send(fail_silently=True)
    except Exception:
        logger.exception("Failed to send admin notification email for order %s", order.reference)


def send_payment_confirmed_email(order):
    subject = f"Paiement reçu — votre commande {order.reference} est en préparation"
    body = (
        f"Bonjour {order.customer_name},\n\n"
        f"Nous avons bien reçu votre virement pour la commande {order.reference}. "
        f"Elle est maintenant en préparation et vous sera expédiée prochainement.\n\n"
        f"Merci de votre confiance,\nL'équipe {SiteSettings.load().display_name}"
    )
    send_mail(
        subject=subject,
        message=body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[order.customer_email],
        fail_silently=True,
    )

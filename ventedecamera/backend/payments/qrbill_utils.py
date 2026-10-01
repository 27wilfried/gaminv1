import io

import qrcode
from qrbill import QRBill


def build_qr_bill_image(settings_obj, amount, reference, currency="CHF") -> "io.BytesIO | None":
    """Renders the Swiss QR-bill payment code for an order as a PNG, ready to
    embed in a ReportLab PDF. Returns None if the bank settings don't yet have
    enough data (IBAN, account holder, address) to build a valid QR-bill.

    We use qrbill's QRBill only to build the standard-compliant payload
    string (`qr_data`), then render it ourselves via `qrcode` — QRBill's own
    `qr_image()`/`as_svg()` return an SVG-based image, which ReportLab's
    `Image` flowable cannot embed directly.
    """
    if not settings_obj.qr_bill_ready:
        return None

    bill = QRBill(
        account=settings_obj.iban.replace(" ", ""),
        creditor={
            "name": settings_obj.account_holder,
            "street": settings_obj.address_street or None,
            "pcode": settings_obj.address_pcode,
            "city": settings_obj.address_city,
            "country": settings_obj.address_country or "CH",
        },
        amount=f"{amount:.2f}",
        currency=currency,
        additional_information=f"Commande {reference}",
    )

    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=2)
    qr.add_data(bill.qr_data())
    qr.make(fit=True)
    image = qr.make_image(fill_color="black", back_color="white")

    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    buffer.seek(0)
    return buffer

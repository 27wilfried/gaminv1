const payments = [
  { label: "VORKASSE", cls: "pay-vorkasse" },
  { label: "PayPal", cls: "pay-paypal", parts: ["Pay", "Pal"] },
  { label: " Pay", cls: "pay-apple" },
  { label: "Klarna.", cls: "pay-klarna" },
  { label: "Mastercard", cls: "pay-mastercard", circles: true },
  { label: "VISA", cls: "pay-visa" },
  { label: "AMEX", cls: "pay-amex" },
  { label: "amazon pay", cls: "pay-amazon", parts: ["amazon", " pay"] },
  { label: "KAUF AUF RECHNUNG", cls: "pay-rechnung" },
];
const partners = [
  { label: "idealo", cls: "pt-idealo" },
  { label: "Geizhals", cls: "pt-geizhals" },
  { label: "billiger.de", cls: "pt-billiger" },
  { label: "preis.de", cls: "pt-preis" },
  { label: "testiger.de", cls: "pt-testiger" },
  { label: "PREIS", cls: "pt-preis-tv" },
  { label: "computeruniverse", cls: "pt-computer" },
];

export default function TrustStrip() {
  return (
    <section className="trust-strip" aria-label="Zahlarten und Partnerportale">
      <div className="shell">
        <div className="trust-row">
          <h2>Zahlarten</h2>
          <ul>
            {payments.map((p) => (
              <li key={p.label} className={`trust-tile ${p.cls}`}>
                {p.circles && <span className="mc mc-red" aria-hidden="true" />}
                {p.circles ? <span className="mc mc-yellow" aria-hidden="true" /> : null}
                {p.parts ? p.parts.map((part, i) => <span key={i} className={`trust-part-${i + 1}`}>{part}</span>) : p.label}
              </li>
            ))}
          </ul>
        </div>
        <div className="trust-row">
          <h2>Partnerportale</h2>
          <ul>
            {partners.map((p) => (
              <li key={p.label} className={`trust-tile ${p.cls}`}>{p.label}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

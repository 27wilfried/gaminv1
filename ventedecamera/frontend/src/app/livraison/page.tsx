import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { fetchShippingSettings, getSiteSettings } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { addressLines, currencyName, pending, site, telHref } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = pageMetadata({
  title: "Versand & Zahlung",
  description:
    "Liefergebiet, Versandkosten, Lieferzeit und Zahlung per Banküberweisung bei PLAYER ONE.",
  path: "/livraison",
});

export default async function LivraisonPage() {
  const [shipping, settings] = await Promise.all([fetchShippingSettings().catch(() => null), getSiteSettings()]);
  const fee = shipping ? Number(shipping.shipping_fee) : null;
  const threshold = shipping ? Number(shipping.free_shipping_threshold) : null;
  const seller = pending(settings.legalName, "Firmenname");
  const address = addressLines(settings);

  return (
    <LegalPage
      eyebrow="Rechtliche Informationen"
      title="Versand & Zahlung."
      lead="Alles zu Liefergebiet, Versandkosten, Lieferzeit und Zahlung per Banküberweisung — transparent, bevor du deine Bestellung abschickst."
      updated="5. Dezember 2026"
      sections={[
        {
          id: "gebiet",
          title: "Liefergebiet und Versandart",
          content: (
            <p>
              Wir liefern PlayStation-, Xbox- und Nintendo-Konsolen sowie Zubehör innerhalb der Schweiz.
              Deine Bestellung wird sorgfältig verpackt als Paket an die von dir angegebene Lieferadresse
              verschickt. Bitte gib eine Adresse an, an der Pakete zu den üblichen Zustellzeiten empfangen
              werden können; abweichende Wünsche wie eine Zustellung an eine Nachbaradresse oder an eine
              Abholstelle klärst du bitte vor der Bestellung mit uns ab.
            </p>
          ),
        },
        {
          id: "kosten",
          title: "Lieferkosten",
          content:
            fee !== null && threshold !== null ? (
              <p>
                {fee === 0 ? (
                  <>Die Lieferung ist für alle Bestellungen kostenlos.</>
                ) : (
                  <>
                    Die Versandkosten betragen <strong>{formatPrice(fee, settings.currency)}</strong> pro
                    Bestellung. Ab einem Einkaufswert von <strong>{formatPrice(threshold, settings.currency)}</strong>{" "}
                    liefern wir kostenlos.
                  </>
                )}{" "}
                Die Kosten werden dir transparent angezeigt, bevor du die Bestellung abschickst, und sind im
                Gesamtbetrag enthalten.
              </p>
            ) : (
              <p>
                Die Versandkosten werden dir transparent angezeigt, bevor du die Bestellung abschickst, und
                sind im Gesamtbetrag enthalten.
              </p>
            ),
        },
        {
          id: "zeit",
          title: "Lieferzeit",
          content: (
            <p>
              Die Lieferzeit beträgt in der Regel <strong>2 bis 4 Werktage</strong>. Nach Zahlungseingang geben
              wir deine Bestellung umgehend zum Versand frei und benachrichtigen dich per E-Mail. Vorbestellte
              Artikel versenden wir, sobald sie bei uns eintreffen — den voraussichtlichen Termin findest du
              auf der jeweiligen Produktseite.
            </p>
          ),
        },
        {
          id: "zahlung",
          title: "Zahlung per Banküberweisung",
          content: (
            <>
              <p>
                Die Zahlung erfolgt per <strong>Banküberweisung (Vorkasse)</strong> in {currencyName(settings.currency)}.
                Mit deiner Bestellbestätigung erhältst du per E-Mail und als PDF unsere Bankverbindung —
                Kontoinhaber, IBAN, BIC und Bank — sowie die Bestellreferenz, die du als Verwendungszweck
                angeben musst. Bei Zahlungen in Schweizer Franken liegt der E-Mail zusätzlich ein QR-Code bei,
                mit dem du die Zahlung direkt in deiner Banking-App erfassen kannst.
              </p>
              <p>
                Deine Bestellung wird <strong>nach Zahlungseingang</strong> freigegeben und versandt. Bitte
                beachte, dass Überweisungen je nach Bank ein bis zwei Werktage dauern können.
              </p>
            </>
          ),
        },
        {
          id: "fragen",
          title: "Fragen zu Lieferung und Zahlung",
          content: (
            <>
              <p>
                Du hast eine Frage zu deiner Bestellung, zum Versand oder zur Zahlung? Melde dich einfach bei
                uns — am schnellsten über das <Link href="/contact">Kontaktformular</Link>, am Telefon oder per
                E-Mail unter Angabe deiner Bestellreferenz.
              </p>
              <p>
                <strong>{seller}</strong>
                {address.length > 0 && (
                  <>
                    <br />
                    {address.map((line, i) => (
                      <span key={i}>
                        {line}
                        <br />
                      </span>
                    ))}
                  </>
                )}
                {settings.email && (
                  <>
                    <a href={`mailto:${settings.email}`}>{settings.email}</a>
                    <br />
                  </>
                )}
                {settings.phone && (
                  <>
                    <a href={telHref(settings.phone)}>{settings.phone}</a>
                    <br />
                  </>
                )}
                {site.domain}
              </p>
            </>
          ),
        },
      ]}
    />
  );
}

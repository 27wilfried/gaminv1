import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Lieferablauf",
  description:
    "So läuft deine Bestellung bei PLAYER ONE ab: von der Bestellung über die Zahlung bis zum Erhalt deiner Konsole.",
  path: "/lieferablauf",
});

const steps = [
  {
    title: "Bestellung aufgeben",
    text: "Du legst Konsolen und Zubehör in den Warenkorb, prüfst deine Angaben und schickst die Bestellung ab. Der Warenkorb zeigt dir vor dem Abschicken den Gesamtbetrag inklusive Versandkosten an.",
  },
  {
    title: "Bestellbestätigung erhalten",
    text: "Sofort danach erhältst du eine Bestätigungs-E-Mail mit unserer Bankverbindung, deiner Bestellreferenz und der Bestellübersicht als PDF — bei Zahlungen in Schweizer Franken inklusive QR-Code für deine Banking-App.",
  },
  {
    title: "Zahlung per Banküberweisung",
    text: "Du überweist den Gesamtbetrag und gibst dabei deine Bestellreferenz als Verwendungszweck an. Achte genau auf die Referenz: Sie ordnet deine Zahlung automatisch deiner Bestellung zu.",
  },
  {
    title: "Vorbereitung nach Zahlungseingang",
    text: "Sobald deine Zahlung bei uns eingegangen ist, wird deine Bestellung freigegeben und geht in die Vorbereitung. Eine E-Mail bestätigt dir dies. Je nach Bank kann die Überweisung ein bis zwei Werktage dauern.",
  },
  {
    title: "Versand und Lieferung",
    text: "Deine Bestellung wird sorgfältig verpackt und verschickt. Die Lieferung erfolgt in der Regel innerhalb von 2 bis 4 Werktagen nach Zahlungseingang. Vorbestellte Artikel versenden wir, sobald sie verfügbar sind.",
  },
  {
    title: "Auspacken und spielen",
    text: "Prüfe deine Bestellung direkt nach Erhalt: Ist alles vollständig und unbeschädigt? Bei einem Mangel oder einer Fehllieferung melde dich mit deiner Bestellreferenz — die Rückgabe- und Erstattungsbedingungen findest du auf der Seite Rückgaben & Erstattungen.",
  },
];

export default function LieferablaufPage() {
  return (
    <LegalPage
      eyebrow="Rechtliche Informationen"
      title="Lieferablauf."
      lead="Von der Bestellung bis zum Auspacken: die einzelnen Schritte deiner Bestellung bei PLAYER ONE."
      updated="5. Dezember 2026"
      sections={[
        {
          id: "ablauf",
          title: "Die Schritte deiner Bestellung",
          content: (
            <ol className="space-y-6">
              {steps.map((step, i) => (
                <li key={step.title}>
                  <strong>
                    {String(i + 1).padStart(2, "0")} — {step.title}.
                  </strong>{" "}
                  {step.text}
                </li>
              ))}
            </ol>
          ),
        },
        {
          id: "status",
          title: "Wo ist meine Bestellung?",
          content: (
            <p>
              Du möchtest wissen, wo deine Bestellung gerade steht? Kontaktiere uns{" "}
              <Link href="/contact">über das Kontaktformular</Link> unter Angabe deiner Bestellreferenz — wir
              sagen dir den aktuellen Status und, sobald versendet, das voraussichtliche Lieferdatum.
            </p>
          ),
        },
        {
          id: "details",
          title: "Weitere Informationen",
          content: (
            <p>
              Details zu Liefergebiet, Versandkosten und Zahlung per Banküberweisung findest du auf der Seite{" "}
              <Link href="/livraison">Versand &amp; Zahlung</Link>. Die Rückgabe- und Erstattungsbedingungen
              sind auf der Seite <Link href="/retours">Rückgaben &amp; Erstattungen</Link> beschrieben.
            </p>
          ),
        },
      ]}
    />
  );
}

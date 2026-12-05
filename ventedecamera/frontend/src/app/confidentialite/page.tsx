import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { getSiteSettings } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import { pending } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Datenschutzerklärung",
  description: "Wie PLAYER ONE persönliche Daten erhebt und verarbeitet.",
  path: "/confidentialite",
});

const usesGoogleAds = !!process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;

export default async function ConfidentialitePage() {
  const company = await getSiteSettings();
  const controller = pending(company.legalName, "Firmenname");
  const contact = company.email ? <a href={`mailto:${company.email}`}>{company.email}</a> : pending(null, "E-Mail-Adresse");

  return (
    <LegalPage
      eyebrow="Rechtliche Hinweise"
      title="Datenschutzerklärung."
      updated="5. Dezember 2026"
      sections={[
        {
          id: "responsable",
          title: "Verantwortlicher für die Datenbearbeitung",
          content: (
            <p>
              Verantwortlich für die Bearbeitung der auf dieser Website erhobenen Daten ist {controller}
              {company.street || company.city ? (
                <>
                  , {company.street ? `${company.street}, ` : ""}
                  {[company.postalCode, company.city].filter(Boolean).join(" ")}
                  {company.country ? `, ${company.country}` : ""}
                </>
              ) : null}
              . Bei Fragen zum Datenschutz: {contact}.
            </p>
          ),
        },
        {
          id: "donnees",
          title: "Erhobene Daten",
          content: (
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Bestellung:</strong> Name, E-Mail-Adresse, Telefonnummer (fakultativ), Lieferadresse, allfällige
                Bemerkung und Details der Bestellung.
              </li>
              <li>
                <strong>Kontaktformular:</strong> Name, E-Mail-Adresse, Betreff und Nachricht.
              </li>
              <li>
                <strong>Newsletter:</strong> E-Mail-Adresse.
              </li>
              <li>
                <strong>Technische Protokolle:</strong> IP-Adresse, Datum und Uhrzeit des Zugriffs sowie Angaben zum
                verwendeten Browser — ausschliesslich für den sicheren und störungsfreien Betrieb der Website.
              </li>
            </ul>
          ),
        },
        {
          id: "finalites",
          title: "Verarbeitungszwecke und Rechtsgrundlagen",
          content: (
            <p>
              Diese Daten dienen der Abwicklung der Bestellung, dem Versand der Zahlungsanweisungen, der Organisation
              der Lieferung, der Information über den Bestellstatus, der Beantwortung von Nachrichten und — bei
              entsprechender Anmeldung — dem Versand des Newsletters. Die Verarbeitung erfolgt auf Grundlage von
              Art. 6 Abs. 1 lit. b DSGVO (Vertragserfüllung) für Bestellungen und Anfragen, auf Grundlage von Art. 6
              Abs. 1 lit. a DSGVO (Einwilligung) für den Newsletter sowie auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO
              (berechtigtes Interesse) für den sicheren Betrieb der Website. Die Daten werden weder verkauft noch zu
              Werbezwecken an Dritte weitergegeben.
            </p>
          ),
        },
        {
          id: "tiers",
          title: "Weitergabe an Dritte",
          content: (
            <p>
              Daten werden nur im für die Vertragserfüllung notwendigen Umfang an Dritte weitergegeben, zum Beispiel an
              Hosting- oder E-Mail-Anbieter oder an das für die Lieferung zuständige Transportunternehmen. Die Bilder
              werden von der Website oder deren Katalogserver ausgeliefert.
            </p>
          ),
        },
        {
          id: "paiement",
          title: "Zahlung",
          content: (
            <p>
              Die Zahlung erfolgt per Banküberweisung direkt auf unser Konto. Zahlungsdaten wie IBAN oder Zahlungsreferenz
              werden ausschliesslich zur Zuordnung der Zahlung zu deiner Bestellung verwendet; wir haben keinen Zugriff auf
              deine Kontodaten.
            </p>
          ),
        },
        {
          id: "conservation",
          title: "Speicherdauer",
          content: (
            <p>
              Daten werden so lange aufbewahrt, als dies für die Bearbeitung der Bestellung und die Einhaltung
              der gesetzlichen Aufbewahrungspflichten erforderlich ist. Die Abmeldung vom Newsletter ist jederzeit auf
              einfache Anfrage möglich.
            </p>
          ),
        },
        {
          id: "cookies",
          title: "Cookies und lokaler Speicher",
          content: usesGoogleAds ? (
            <p>
              Der Inhalt des Warenkorbs wird im lokalen Speicher des Browsers gespeichert. Die Website nutzt
              zudem Google Ads (Google LLC), um die Wirksamkeit ihrer Werbeanzeigen zu messen; dieser Dienst kann
              Cookies setzen und Navigationsdaten verarbeiten.
            </p>
          ) : (
            <p>
              Der Inhalt des Warenkorbs wird im lokalen Speicher des Browsers gespeichert, ausschliesslich um ihn
              zwischen zwei Besuchen zu erhalten. Es werden keine Werbe- oder Tracking-Cookies verwendet.
            </p>
          ),
        },
        {
          id: "droits",
          title: "Rechte der betroffenen Person",
          content: (
            <p>
              Du hast das Recht auf Auskunft über die gespeicherten Daten sowie auf Berichtigung, Löschung,
              Einschränkung der Bearbeitung, Datenübertragbarkeit und Widerspruch gegen eine auf berechtigtem
              Interesse beruhende Bearbeitung. Richte deine Anfrage einfach an {contact}. Darüber hinaus hast du das
              Recht, dich bei einer Datenschutz-Aufsichtsbehörde zu beschweren — für uns ist der Berliner Beauftragte
              für Datenschutz und Informationsfreiheit zuständig.
            </p>
          ),
        },
      ]}
    />
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { getSiteSettings } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import { currencyName, pending, site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Allgemeine Geschäftsbedingungen",
  description: "Allgemeine Geschäftsbedingungen für Bestellungen auf der Website PLAYER ONE.",
  path: "/cgv",
});

export default async function CgvPage() {
  const settings = await getSiteSettings();
  const seller = pending(settings.legalName, "Firmenname");

  return (
    <LegalPage
      eyebrow="Rechtliche Hinweise"
      title="Allgemeine Geschäftsbedingungen."
      updated="5. Dezember 2026"
      sections={[
        {
          id: "champ",
          title: "Geltungsbereich und Vertragspartner",
          content: (
            <p>
              Diese allgemeinen Geschäftsbedingungen gelten für alle Bestellungen von neuen und generalüberholten
              Spielkonsolen, Spielen und Zubehör, die auf der Website {site.name}, betrieben von {seller}
              {settings.street || settings.city ? (
                <>
                  , {settings.street ? `${settings.street}, ` : ""}
                  {[settings.postalCode, settings.city].filter(Boolean).join(" ")}
                  {settings.country ? `, ${settings.country}` : ""}
                </>
              ) : null}
              , angeboten werden. Mit dem Abschicken einer Bestellung erklärt der Kunde, diese gelesen und akzeptiert
              zu haben. Vertragssprache ist Deutsch.
            </p>
          ),
        },
        {id:"produits",title:"Konsolen, Zustand und Lieferumfang",content:<p>Plattform, Modell, Zustand und enthaltene Zubehörteile sind auf der jeweiligen Produktseite angegeben. Ein generalüberholter Artikel kann Gebrauchsspuren aufweisen, die in dessen Angebot beschrieben sind. Spiele, Abonnements, Onlinedienste und Zubehör, die auf einem Bild sichtbar sind, sind nur enthalten, wenn die Produktseite dies ausdrücklich angibt. Die Kompatibilität von Spielen und Diensten hängt vom angegebenen Modell und der Region ab.</p>},
        {
          id: "contrat",
          title: "Zustandekommen des Vertrags",
          content: (
            <p>
              Mit dem Abschicken der Bestellung gibt der Kunde ein verbindliches Kaufangebot für die ausgewählten
              Produkte ab. Der Kaufvertrag kommt mit dem Eingang der Zahlung per Banküberweisung zustande. Eine
              Bestätigungs-E-Mail mit der Zusammenfassung der Bestellung wird sofort nach deren Abschicken versendet.
            </p>
          ),
        },
        {
          id: "prix",
          title: "Preise und Zahlung",
          content: (
            <p>
              Die Preise sind in {currencyName(settings.currency)} angegeben und enthalten die gesetzliche
              Mehrwertsteuer. Allfällige Versandkosten werden im Warenkorb vor dem Abschicken der Bestellung angezeigt.
              Die Zahlung erfolgt ausschliesslich per Banküberweisung gemäss den nach der Bestellung per E-Mail
              übermittelten Anweisungen.
            </p>
          ),
        },
        {
          id: "livraison",
          title: "Lieferung",
          content: (
            <p>
              Die Bestellung wird nach Eingang der Zahlung innerhalb der auf der Produktseite angegebenen Frist
              versandt. Diese Frist kann bei Vorbestellungen länger sein. Siehe die Seite{" "}
              <Link href="/livraison">Versand &amp; Zahlung</Link> und den Ablauf deiner Bestellung auf der Seite{" "}
              <Link href="/lieferablauf">Lieferablauf</Link>.
            </p>
          ),
        },
        {
          id: "eigentum",
          title: "Eigentumsvorbehalt",
          content: <p>Die gelieferte Ware bleibt bis zur vollständigen Bezahlung Eigentum von {seller}.</p>,
        },
        {
          id: "retours",
          title: "Widerrufsrecht, Rückgabe und Erstattung",
          content: (
            <p>
              Das gesetzliche Widerrufsrecht sowie die Bedingungen für Rückgabe, Stornierung und Erstattung sind auf
              der Seite <Link href="/retours">Rückgabe und Erstattung</Link> im Detail beschrieben.
            </p>
          ),
        },
        {
          id: "garantie",
          title: "Mängel und Kundendienst",
          content: (
            <p>
              Um eine Störung zu melden, genügt eine Nachricht an uns mit der Bestellreferenz und einer Beschreibung
              des Problems. Die produktspezifischen Garantiebedingungen sind auf der Produktseite oder im Angebot
              angegeben; die zwingenden gesetzlichen Gewährleistungsrechte bleiben vorbehalten. Eine allfällige
              Herstellergarantie ist getrennt von der Bearbeitung der Anfrage durch den Verkäufer zu behandeln.
            </p>
          ),
        },
        {
          id: "responsabilite",
          title: "Haftung",
          content: (
            <p>
              {seller} haftet für Schäden im gesetzlich vorgesehenen Umfang, insbesondere bei grober Fahrlässigkeit
              oder Vorsatz. Eine Haftung für einfache Fahrlässigkeit besteht nur bei Verletzung wesentlicher
              Vertragspflichten.
            </p>
          ),
        },
        {
          id: "droit",
          title: "Anwendbares Recht und Gerichtsstand",
          content: (
            <p>
              Diese Bedingungen unterliegen deutschem Recht unter Ausschluss des UN-Kaufrechts. Gerichtsstand ist der
              Sitz von {seller} ({settings.city || "Berlin"}), vorbehaltlich der gesetzlich zwingenden Gerichtsstände,
              insbesondere der für Verbraucher mit Wohnsitz ausserhalb Deutschlands geltenden Bestimmungen.
            </p>
          ),
        },
      ]}
    />
  );
}

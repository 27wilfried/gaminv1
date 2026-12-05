import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { getSiteSettings } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import { pending } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Rückgabe und Erstattung",
  description: "Bedingungen für Rückgabe, Stornierung und Erstattung von PLAYER ONE-Bestellungen.",
  path: "/retours",
});

export default async function RetoursPage() {
  const company = await getSiteSettings();
  const seller = pending(company.legalName, "Firmenname");
  const returnAddress = [company.street, [company.postalCode, company.city].filter(Boolean).join(" "), company.country]
    .filter(Boolean)
    .join(", ");

  return (
    <LegalPage
      eyebrow="Informationen"
      title="Rückgabe und Erstattung."
      updated="5. Dezember 2026"
      sections={[
        {
          id: "widerruf",
          title: "Widerrufsrecht",
          content: (
            <p>
              Verbraucher haben bei einem Fernabsatzvertrag das Recht, den Vertrag innerhalb von 14 Tagen ohne Angabe
              von Gründen zu widerrufen. Die Frist beginnt mit dem Tag, an dem du oder ein von dir benannter Dritter,
              der nicht der Beförderer ist, die Ware in Besitz genommen hat. Den Widerruf erklärst du einfach per
              E-Mail — <Link href="/contact">kontaktiere uns</Link> mit deiner Bestellreferenz.
            </p>
          ),
        },
        {
          id: "defaut",
          title: "Defektes oder nicht konformes Produkt",
          content: (
            <p>
              Wenn ein Artikel einen Mangel aufweist oder nicht deiner Bestellung entspricht, <Link href="/contact">kontaktiere uns</Link>{" "}
              nach Erhalt mit einigen Bildern und deiner Bestellreferenz. Wir tauschen den Artikel um oder erstatten ihn.
            </p>
          ),
        },
        {
          id: "annulation",
          title: "Stornierung oder Änderung",
          content: (
            <p>
              Solange die Zahlung noch nicht bestätigt und die Bestellung nicht in Vorbereitung ist, kannst du sie
              kostenlos stornieren oder ändern — kontaktiere uns dazu einfach.
            </p>
          ),
        },
        {
          id: "retour",
          title: "Rückgabe innerhalb von 14 Tagen",
          content: (
            <>
              <p>
                Unsere Verkaufspolitik erlaubt dir, eine Konsole innerhalb von 14 Tagen nach Erhalt zurückzugeben, ohne Gründe
                anzugeben, sofern sie vollständig, unbenutzt und in der Originalverpackung ist.
              </p>
              <p>
                Bitte <Link href="/contact">kontaktiere uns</Link> vor jedem Versand: Wir teilen dir die
                Rückgabemodalitäten mit.
              </p>
            </>
          ),
        },
        {id:"console",title:"Die Rückgabe einer Konsole vorbereiten",content:<p>Nach der Einigung über die Rückgabemodalitäten entfernst du deine Konten, Zahlungsmittel und persönlichen Datenträger und setzt die Konsole — soweit möglich — zurück. Mitgelieferte Controller, Kabel und Zubehör liegen der Rückgabe bei, und das Gerät wird für den Transport geschützt. Falls ein Defekt das Zurücksetzen verhindert, melde dies vor dem Versand. Mängel und Nichtkonformitäten werden getrennt von der Rückgabe eines unbenutzten Artikels behandelt.</p>},
        {
          id: "adresse",
          title: "Rücksendeadresse",
          content: (
            <p>
              Rücksendungen sind an {seller}
              {returnAddress ? (
                <>
                  , {returnAddress}
                </>
              ) : null} zu richten, nach vorheriger Absprache mit unserem Kundendienst.
            </p>
          ),
        },
        {
          id: "formular",
          title: "Muster-Widerrufsformular",
          content: (
            <p>
              (Wenn du den Vertrag widerrufen willst, dann füllt bitte dieses Formular aus und sendet es zurück.) — An{" "}
              {seller}
              {returnAddress ? (
                <>
                  , {returnAddress}
                </>
              ) : null}
              : Hiermit widerrufe(n) ich/wir den von mir/uns abgeschlossenen Vertrag über den Kauf der folgenden Waren
              (Bestellreferenz: ______), bestellt am ______, erhalten am ______. Name, Adresse und Unterschrift des/der
              Verbraucher(s): ______, Datum: ______.
            </p>
          ),
        },
        {
          id: "remboursement",
          title: "Erstattungsfristen",
          content: (
            <p>
              Bei Stornierung oder akzeptierter Rückgabe erfolgt die Erstattung per Banküberweisung innerhalb von
              5 bis 7 Werktagen.
            </p>
          ),
        },
      ]}
    />
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { getSiteSettings } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import { pending, site, telHref } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Impressum",
  description: "Impressum der Website PLAYER ONE.",
  path: "/mentions-legales",
});

export default async function MentionsLegalesPage() {
  const company = await getSiteSettings();
  const locality = [company.postalCode, company.city].filter(Boolean).join(" ");

  return (
    <LegalPage
      eyebrow="Rechtliche Hinweise"
      title="Impressum."
      sections={[
        {
          id: "editeur",
          title: "Angaben gemäss § 5 DDG",
          content: (
            <p>
              {pending(company.legalName, "Firmenname")}
              <br />
              {pending(company.street, "Strasse und Nummer")}
              <br />
              {pending(locality === "" ? null : locality, "PLZ und Ort")}
              <br />
              {pending(company.country, "Land")}
              <br />
              Vertreten durch die Geschäftsführung.
            </p>
          ),
        },
        {
          id: "registre",
          title: "Handelsregister",
          content: (
            <p>
              Registergericht: {pending(company.registryCourt, "Registergericht")}
              <br />
              Registernummer: {pending(company.registryNumber, "Registernummer")}
              <br />
              EUID (Identifikationsschlüssel für Europäische Register): {pending(company.euid, "EUID")}
            </p>
          ),
        },
        {
          id: "contact",
          title: "Kontakt",
          content: (
            <p>
              E-Mail: {company.email ? <a href={`mailto:${company.email}`}>{company.email}</a> : pending(null, "E-Mail-Adresse")}
              {company.phone && (
                <>
                  <br />
                  Telefon: <a href={telHref(company.phone)}>{company.phone}</a>
                </>
              )}
            </p>
          ),
        },
        {
          id: "responsable",
          title: "Verantwortlich für den Inhalt",
          content: (
            <p>
              Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV:
              <br />
              {pending(company.legalName, "Firmenname")}
              <br />
              {pending(company.street, "Strasse und Nummer")}, {pending(locality === "" ? null : locality, "PLZ und Ort")}
            </p>
          ),
        },
        {
          id: "streitschlichtung",
          title: "Streitschlichtung",
          content: (
            <p>
              Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit:{" "}
              <a href="https://ec.europa.eu/consumers/odr/" rel="nofollow noopener" target="_blank">
                https://ec.europa.eu/consumers/odr/
              </a>
              . Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer
              Verbraucherschlichtungsstelle teilzunehmen.
            </p>
          ),
        },
        {
          id: "responsabilite",
          title: "Haftung für Inhalte und Links",
          content: (
            <>
              <p>
                Die Inhalte dieser Website wurden mit Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und
                Aktualität der Inhalte wird jedoch keine Gewähr übernommen.
              </p>
              <p>
                Trotz sorgfältiger inhaltlicher Kontrolle wird keine Haftung für den Inhalt externer Links übernommen.
                Für den Inhalt der verlinkten Seiten sind ausschliesslich deren Betreiber verantwortlich.
              </p>
            </>
          ),
        },
        {
          id: "droits",
          title: "Urheberrecht",
          content: (
            <>
              <p>
                Die Inhalte der Website {site.name} (Texte, Bilder, grafische Elemente) sind urheberrechtlich
                geschützt. Jede Vervielfältigung oder Verwendung ohne ausdrückliche Genehmigung ist untersagt.
              </p>
              <p>
                Die Bilder von Konsolen und Zubehör stammen unter anderem von Wikimedia Commons und Pexels. Quellen, Autoren und anwendbare Lizenzen findest du unter den <Link href="/credits-images">Bildnachweisen</Link>. Die durch diese Lizenzen gewährten Rechte bleiben bestehen.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}

import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { getSiteSettings } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import { pending, site, telHref } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Mentions légales",
  description: "Mentions légales du site Numérique Photo.",
  path: "/mentions-legales",
});

export default async function MentionsLegalesPage() {
  const company = await getSiteSettings();

  return (
    <LegalPage
      eyebrow="Informations légales"
      title="Mentions légales."
      sections={[
        {
          id: "editeur",
          title: "Éditeur du site",
          content: (
            <p>
              {pending(company.legalName, "raison sociale")}
              <br />
              {pending(company.street, "rue et numéro")}
              <br />
              {pending(company.postalCode, "NPA")} {pending(company.city, "localité")}
              <br />
              {pending(company.country, "pays")}
            </p>
          ),
        },
        {
          id: "registre",
          title: "Registre du commerce",
          content: <p>Numéro IDE : {pending(company.uid, "numéro IDE")}</p>,
        },
        {
          id: "contact",
          title: "Contact",
          content: (
            <p>
              E-mail : {company.email ? <a href={`mailto:${company.email}`}>{company.email}</a> : pending(null, "adresse e-mail")}
              {company.phone && (
                <>
                  <br />
                  Téléphone : <a href={telHref(company.phone)}>{company.phone}</a>
                </>
              )}
            </p>
          ),
        },
        {
          id: "responsabilite",
          title: "Exclusion de responsabilité",
          content: (
            <p>
              Malgré un contrôle attentif des contenus, nous déclinons toute responsabilité quant au contenu des liens
              externes. Les exploitants des pages liées sont seuls responsables de leur contenu.
            </p>
          ),
        },
        {
          id: "droits",
          title: "Droits d'auteur",
          content: (
            <>
              <p>
                Les contenus du site {site.domain} (textes, images, éléments graphiques) sont protégés par le droit
                d&apos;auteur. Toute reproduction ou utilisation sans autorisation expresse est interdite.
              </p>
              <p>
                Certaines photographies d&apos;illustration proviennent d&apos;Unsplash (unsplash.com) et sont utilisées
                selon la licence Unsplash.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}

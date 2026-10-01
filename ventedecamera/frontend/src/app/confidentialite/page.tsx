import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { getSiteSettings } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import { pending } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Politique de confidentialité",
  description: "Comment Numérique Photo collecte et traite vos données personnelles.",
  path: "/confidentialite",
});

const usesGoogleAds = !!process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;

export default async function ConfidentialitePage() {
  const company = await getSiteSettings();
  const controller = pending(company.legalName, "raison sociale");
  const contact = company.email ? <a href={`mailto:${company.email}`}>{company.email}</a> : pending(null, "adresse e-mail");

  return (
    <LegalPage
      eyebrow="Informations légales"
      title="Politique de confidentialité."
      updated="septembre 2026"
      sections={[
        {
          id: "responsable",
          title: "Responsable du traitement",
          content: (
            <p>
              Le responsable du traitement des données collectées sur ce site est {controller}. Pour toute question
              relative à la protection des données : {contact}.
            </p>
          ),
        },
        {
          id: "donnees",
          title: "Données collectées",
          content: (
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Commande :</strong> nom, adresse e-mail, téléphone (facultatif), adresse de livraison, remarque
                éventuelle et détail de la commande.
              </li>
              <li>
                <strong>Formulaire de contact :</strong> nom, adresse e-mail, sujet et message.
              </li>
              <li>
                <strong>Newsletter :</strong> adresse e-mail.
              </li>
            </ul>
          ),
        },
        {
          id: "finalites",
          title: "Finalités",
          content: (
            <p>
              Ces données servent à traiter votre commande, à vous transmettre les instructions de paiement, à organiser
              la livraison, à vous tenir informé de l&apos;état de la commande, à répondre à vos messages et, si vous
              vous y êtes inscrit, à vous envoyer la newsletter. Elles ne sont jamais vendues ni transmises à des tiers
              à des fins publicitaires.
            </p>
          ),
        },
        {
          id: "tiers",
          title: "Transmission à des tiers",
          content: (
            <p>
              Les données ne sont transmises à des tiers que dans la mesure nécessaire à l&apos;exécution du contrat,
              par exemple au transporteur chargé de la livraison. Certaines images d&apos;illustration du site sont
              servies par Unsplash (images.unsplash.com), qui reçoit à cette occasion l&apos;adresse IP du visiteur.
            </p>
          ),
        },
        {
          id: "conservation",
          title: "Durée de conservation",
          content: (
            <p>
              Les données sont conservées aussi longtemps que nécessaire au traitement de la commande et au respect
              des obligations légales de conservation. Vous pouvez vous désinscrire de la newsletter à tout moment sur
              simple demande.
            </p>
          ),
        },
        {
          id: "droits",
          title: "Vos droits",
          content: (
            <p>
              Vous pouvez à tout moment demander l&apos;accès à vos données, leur rectification ou leur effacement, ou
              la limitation de leur traitement, en écrivant à {contact}.
            </p>
          ),
        },
        {
          id: "cookies",
          title: "Cookies et stockage local",
          content: usesGoogleAds ? (
            <p>
              Le contenu de votre panier est enregistré dans le stockage local de votre navigateur. Le site utilise
              également Google Ads (Google LLC) afin de mesurer l&apos;efficacité de ses annonces ; ce service peut
              déposer des cookies et traiter des données de navigation.
            </p>
          ) : (
            <p>
              Le contenu de votre panier est enregistré dans le stockage local de votre navigateur, uniquement pour
              le conserver entre deux visites. Aucun cookie publicitaire ni de suivi n&apos;est utilisé.
            </p>
          ),
        },
      ]}
    />
  );
}

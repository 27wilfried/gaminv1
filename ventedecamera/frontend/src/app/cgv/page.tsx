import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { getSiteSettings } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import { currencyName, pending, site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Conditions générales de vente",
  description: "Conditions générales de vente applicables aux commandes passées sur le site Numérique Photo.",
  path: "/cgv",
});

export default async function CgvPage() {
  const settings = await getSiteSettings();
  const seller = pending(settings.legalName, "raison sociale");

  return (
    <LegalPage
      eyebrow="Informations légales"
      title="Conditions générales de vente."
      updated="septembre 2026"
      sections={[
        {
          id: "champ",
          title: "Champ d'application",
          content: (
            <p>
              Les présentes conditions générales de vente s&apos;appliquent à toutes les commandes passées sur le site{" "}
              {site.domain}, exploité par {seller}. En validant une commande, le client déclare les avoir lues et
              acceptées.
            </p>
          ),
        },
        {
          id: "contrat",
          title: "Conclusion du contrat",
          content: (
            <p>
              En validant sa commande, le client fait une offre ferme d&apos;achat des produits sélectionnés. Le contrat
              de vente est conclu à la réception de son paiement par virement bancaire. Un e-mail de confirmation
              récapitulant la commande lui est envoyé dès la validation.
            </p>
          ),
        },
        {
          id: "prix",
          title: "Prix et paiement",
          content: (
            <p>
              Les prix sont indiqués en {currencyName(settings.currency)}. Les frais de livraison éventuels sont affichés dans le
              panier avant la validation de la commande. Le paiement s&apos;effectue exclusivement par virement bancaire,
              selon les instructions transmises par e-mail après la commande.
            </p>
          ),
        },
        {
          id: "livraison",
          title: "Livraison",
          content: (
            <p>
              La commande est expédiée après réception du paiement, dans le délai indiqué sur la fiche produit. Ce
              délai peut être plus long pour les articles en précommande. Voir la page{" "}
              <Link href="/livraison">Livraison et paiement</Link>.
            </p>
          ),
        },
        {
          id: "retours",
          title: "Retours et remboursements",
          content: (
            <p>
              Les conditions de retour, d&apos;annulation et de remboursement sont détaillées sur la page{" "}
              <Link href="/retours">Retours et remboursements</Link>.
            </p>
          ),
        },
        {
          id: "responsabilite",
          title: "Responsabilité",
          content: (
            <p>
              {seller} répond des dommages dans les limites prévues par la loi, en particulier en cas de faute grave ou
              intentionnelle.
            </p>
          ),
        },
        {
          id: "droit",
          title: "Droit applicable et for",
          content: (
            <p>
              Les présentes conditions sont soumises au droit suisse. Le for est au siège de {seller}, sous réserve des
              fors impératifs prévus par la loi.
            </p>
          ),
        },
      ]}
    />
  );
}

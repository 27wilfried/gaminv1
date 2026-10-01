import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { fetchShippingSettings, getSiteSettings } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { currencyName } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = pageMetadata({
  title: "Livraison et paiement",
  description:
    "Frais de livraison, paiement et étapes de votre commande chez Numérique Photo.",
  path: "/livraison",
});

export default async function LivraisonPage() {
  const [shipping, settings] = await Promise.all([fetchShippingSettings().catch(() => null), getSiteSettings()]);
  const fee = shipping ? Number(shipping.shipping_fee) : null;
  const threshold = shipping ? Number(shipping.free_shipping_threshold) : null;

  return (
    <LegalPage
      eyebrow="Informations"
      title="Livraison et paiement."
      lead="De la validation du panier à la réception de votre équipement, voici comment se déroule une commande."
      sections={[
        {
          id: "frais",
          title: "Frais de livraison",
          content:
            fee !== null && threshold !== null ? (
              <p>
                {fee === 0 ? (
                  <>La livraison est offerte sur toutes les commandes.</>
                ) : (
                  <>
                    Les frais de livraison s&apos;élèvent à <strong>{formatPrice(fee, settings.currency)}</strong> par commande. Ils sont{" "}
                    <strong>offerts dès {formatPrice(threshold, settings.currency)}</strong> d&apos;achat.
                  </>
                )}{" "}
                Le montant exact est affiché dans votre panier avant la validation de la commande.
              </p>
            ) : (
              <p>Le montant des frais de livraison est affiché dans votre panier avant la validation de la commande.</p>
            ),
        },
        {
          id: "etapes",
          title: "Les étapes de votre commande",
          content: (
            <ol className="space-y-4">
              <li>
                <strong>Commande.</strong> Vous validez votre panier et vos coordonnées. Vous recevez aussitôt un
                e-mail de confirmation avec le récapitulatif PDF de votre commande.
              </li>
              <li>
                <strong>Paiement.</strong> Vous réglez le montant total à l&apos;aide des informations de paiement et
                de la référence de commande communiquées dans l&apos;e-mail.
              </li>
              <li>
                <strong>Préparation.</strong> Dès réception du paiement, votre commande passe en préparation et un
                e-mail vous le confirme.
              </li>
              <li>
                <strong>Livraison.</strong> Le délai indiqué sur chaque fiche produit court à partir de la réception du
                paiement. Les articles en précommande sont expédiés dès leur disponibilité.
              </li>
            </ol>
          ),
        },
        {
          id: "paiement",
          title: "Paiement",
          content: (
            <p>
              Le paiement s&apos;effectue en {currencyName(settings.currency)}. Les informations de paiement et la
              référence à indiquer figurent sur la page de confirmation de commande et dans l&apos;e-mail de
              confirmation. Votre commande est définitivement confirmée à réception du paiement.
            </p>
          ),
        },
        {
          id: "questions",
          title: "Une question ?",
          content: (
            <p>
              Pour toute question sur une commande en cours, <Link href="/contact">contactez-nous</Link> en indiquant
              votre référence de commande. Les conditions de retour sont détaillées sur la page{" "}
              <Link href="/retours">Retours et remboursements</Link>.
            </p>
          ),
        },
      ]}
    />
  );
}

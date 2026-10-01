import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Retours et remboursements",
  description: "Conditions de retour, d'annulation et de remboursement des commandes Numérique Photo.",
  path: "/retours",
});

export default function RetoursPage() {
  return (
    <LegalPage
      eyebrow="Informations"
      title="Retours et remboursements."
      updated="septembre 2026"
      sections={[
        {
          id: "defaut",
          title: "Produit défectueux ou non conforme",
          content: (
            <p>
              Si un article présente un défaut ou ne correspond pas à votre commande, <Link href="/contact">contactez-nous</Link>{" "}
              dès sa réception en joignant quelques photos et votre référence de commande. Nous procédons à un échange
              ou à un remboursement.
            </p>
          ),
        },
        {
          id: "annulation",
          title: "Annulation ou modification",
          content: (
            <p>
              Tant que votre paiement n&apos;a pas été confirmé et que la commande n&apos;est pas en préparation, vous
              pouvez l&apos;annuler ou la modifier sans frais en nous contactant.
            </p>
          ),
        },
        {
          id: "retour",
          title: "Retour sous 14 jours",
          content: (
            <>
              <p>
                Vous pouvez retourner un article dans les 14 jours suivant sa réception, sans avoir à justifier votre
                décision, à condition qu&apos;il soit complet, non utilisé et dans son emballage d&apos;origine.
              </p>
              <p>
                Merci de nous <Link href="/contact">contacter</Link> avant tout envoi : nous vous indiquerons les
                modalités de retour.
              </p>
            </>
          ),
        },
        {
          id: "remboursement",
          title: "Délais de remboursement",
          content: (
            <p>
              En cas d&apos;annulation ou de retour accepté, le remboursement est effectué par virement bancaire dans un
              délai de 5 à 7 jours ouvrables.
            </p>
          ),
        },
      ]}
    />
  );
}

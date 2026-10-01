import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Page introuvable",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <div className="shell flex min-h-[70vh] flex-col items-start justify-center py-24">
      <p className="eyebrow flex items-center gap-3 text-muted">
        <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
        Erreur 404
      </p>
      <h1 className="display-xl mt-5">Hors champ.</h1>
      <p className="lead mt-5 max-w-lg text-muted">
        Cette page n&apos;existe pas ou a été déplacée. Reprenons le cadrage depuis la boutique.
      </p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/boutique" className="btn btn-primary">
          Explorer la boutique
          <ArrowRightIcon className="btn-arrow h-4 w-4" />
        </Link>
        <Link href="/" className="btn btn-outline">
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}

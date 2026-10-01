"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="shell flex min-h-[70vh] flex-col items-start justify-center py-24">
      <p className="eyebrow flex items-center gap-3 text-muted">
        <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
        Erreur
      </p>
      <h1 className="display-xl mt-5">Mise au point en cours.</h1>
      <p className="lead mt-5 max-w-lg text-muted">
        Cette page n&apos;a pas pu être chargée. Réessayez dans un instant ; si le problème persiste, contactez-nous.
      </p>
      <div className="mt-10 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">
          Réessayer
        </button>
        <Link href="/contact" className="btn btn-outline">
          Nous contacter
        </Link>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="shell flex min-h-[70vh] flex-col items-start justify-center py-24">
      <p className="eyebrow flex items-center gap-3 text-muted">
        <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
        Fehler
      </p>
      <h1 className="display-xl mt-5">Wir stellen gerade scharf.</h1>
      <p className="lead mt-5 max-w-lg text-muted">
        Diese Seite konnte nicht geladen werden. Versuche es gleich noch einmal; wenn das Problem bestehen bleibt, kontaktiere uns.
      </p>
      <div className="mt-10 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">
          Erneut versuchen
        </button>
        <Link href="/contact" className="btn btn-outline">
          Kontaktiere uns
        </Link>
      </div>
    </div>
  );
}

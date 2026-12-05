import { fetchShopReviews } from "@/lib/api";

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={`${rating} von 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
          <path
            d="M10 1.5l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3-5.4 3 1.3-6-4.6-4.1 6.1-.6z"
            fill={i < rating ? "#111111" : "none"}
            stroke="#111111"
            strokeWidth="1.2"
          />
        </svg>
      ))}
    </div>
  );
}

/** Published shop reviews, managed in the Django admin. Renders nothing when there are none. */
export default async function ProductReviews() {
  const reviews = await fetchShopReviews().catch(() => []);
  if (reviews.length === 0) return null;

  return (
    <section aria-labelledby="titre-avis" className="shell py-20 lg:py-28">
      <p className="eyebrow flex items-center gap-3 text-muted">
        <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
        Kundenbewertungen
      </p>
      <h2 id="titre-avis" className="display-md mt-4">
        Diese Gamer vertrauen uns.
      </h2>
      <div className="mt-10 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
        {reviews.map((r) => (
          <figure key={r.id} className="flex flex-col bg-[#191a1e] p-6">
            <Stars rating={r.rating} />
            <blockquote className="mt-4 flex-1 leading-relaxed">&ldquo;{r.text}&rdquo;</blockquote>
            <figcaption className="mt-5 text-sm font-semibold">
              {r.author_name}
              {r.author_location && <span className="font-normal text-muted"> — {r.author_location}</span>}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

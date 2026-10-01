import Link from "next/link";
import type { Product } from "@/lib/types";
import { ArrowRightIcon } from "./Icons";
import { ProductGrid } from "./ProductCard";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

const FEATURED_COUNT = 8;

/** Badged products first (best sellers, new…), then promotions, then the newest. */
function pickFeatured(products: Product[]): Product[] {
  const score = (p: Product) => (p.badge ? 2 : 0) + (p.compareAtPrice ? 1 : 0);
  return [...products]
    .filter((p) => p.stock !== "out_of_stock")
    .sort((a, b) => score(b) - score(a) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, FEATURED_COUNT);
}

export default function FeaturedProducts({ products }: { products: Product[] }) {
  const featured = pickFeatured(products);

  return (
    <section aria-labelledby="titre-selection" className="bg-cream py-20 lg:py-32">
      <div className="shell">
        <Reveal>
          <SectionHeading
            id="titre-selection"
            eyebrow="Notre sélection"
            title="L'équipement qui fait la différence."
            link={featured.length > 0 ? { href: "/boutique", label: "Voir tous les produits" } : undefined}
          />
        </Reveal>

        <div className="mt-12 lg:mt-16">
          {featured.length > 0 ? (
            <ProductGrid products={featured} />
          ) : (
            <div className="flex flex-col items-start gap-6 border border-line bg-white p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <p className="text-xl font-semibold tracking-tight">Notre sélection arrive très bientôt.</p>
                <p className="mt-2 text-muted">
                  Les premiers produits sont en cours de mise en ligne. Une question sur un équipement en
                  particulier ? Écrivez-nous.
                </p>
              </div>
              <Link href="/contact" className="btn btn-outline">
                Nous contacter
                <ArrowRightIcon className="btn-arrow h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

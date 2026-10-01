import type { Metadata } from "next";
import Catalog from "@/components/Catalog";
import { fetchCategories, fetchProducts, getSiteSettings } from "@/lib/api";
import { filtersFromSearchParams, hasActiveFilters } from "@/lib/catalog";
import { pluralize } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

const describe = (currency: string) =>
  `Appareils photo Canon, Fujifilm, Sony, Nikon, Panasonic et accessoires : parcourez tout le matériel photo sélectionné par Numérique Photo. Prix en ${currency}.`;

export async function generateMetadata({ searchParams }: PageProps<"/boutique">): Promise<Metadata> {
  const [query, settings] = await Promise.all([searchParams, getSiteSettings()]);
  const filters = filtersFromSearchParams(query);
  const meta = pageMetadata({
    title: "Boutique — matériel photo et vidéo",
    description: describe(settings.currency),
    path: "/boutique",
  });
  // Filtered / search views stay out of the index; the canonical is the full shop.
  if (hasActiveFilters(filters)) meta.robots = { index: false, follow: true };
  return meta;
}

export default async function BoutiquePage({ searchParams }: PageProps<"/boutique">) {
  const [products, categories, params] = await Promise.all([
    fetchProducts().catch(() => []),
    fetchCategories().catch(() => []),
    searchParams,
  ]);
  const filters = filtersFromSearchParams(params);

  return (
    <div className="shell pb-24 pt-12 lg:pb-32 lg:pt-20">
      <header className="grid gap-6 pb-10 lg:grid-cols-[1fr_auto] lg:items-end lg:pb-14">
        <div>
          <p className="eyebrow flex items-center gap-3 text-muted">
            <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
            Boutique
          </p>
          <h1 className="display-xl mt-5">Tout l&apos;équipement.</h1>
          <p className="lead mt-5 max-w-xl text-muted">
            Appareils photo Canon, Fujifilm, Sony, Nikon, Panasonic et leurs accessoires : une sélection pensée pour les photographes et
            les créateurs de contenu.
          </p>
        </div>
        {products.length > 0 && (
          <p className="text-sm text-muted">{pluralize(products.length, "référence")} disponibles en ligne</p>
        )}
      </header>

      <Catalog
        key={JSON.stringify(filters)}
        products={products}
        categories={categories}
        initialFilters={filters}
      />
    </div>
  );
}

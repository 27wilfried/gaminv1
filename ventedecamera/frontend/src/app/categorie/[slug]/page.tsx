import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Catalog from "@/components/Catalog";
import { categoryPicture } from "@/components/CategoryShowcase";
import JsonLd from "@/components/JsonLd";
import { fetchCategories, fetchCategory, fetchProducts, getSiteSettings } from "@/lib/api";
import { filtersFromSearchParams, hasActiveFilters } from "@/lib/catalog";
import { pluralize } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { SITE_URL, brandHref, cameraBrands, cameraCategorySlug } from "@/lib/site";

export const revalidate = 60;

function describe(name: string, description: string, currency: string) {
  return description || `${name} : découvrez notre sélection de matériel photo chez Numérique Photo. Prix en ${currency}.`;
}

export async function generateMetadata({ params, searchParams }: PageProps<"/categorie/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [category, settings] = await Promise.all([fetchCategory(slug).catch(() => null), getSiteSettings()]);
  if (!category) return { title: "Catégorie introuvable" };
  const meta = pageMetadata({
    title: category.name,
    description: describe(category.name, category.description, settings.currency),
    path: `/categorie/${category.slug}`,
    image: { url: categoryPicture(category).src, alt: category.name },
  });
  if (hasActiveFilters(filtersFromSearchParams(await searchParams))) meta.robots = { index: false, follow: true };
  return meta;
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/categorie/[slug]">) {
  const { slug } = await params;
  const category = await fetchCategory(slug);
  if (!category) notFound();

  const [products, categories, query, settings] = await Promise.all([
    fetchProducts().catch(() => []),
    fetchCategories().catch(() => []),
    searchParams,
    getSiteSettings(),
  ]);
  const inCategory = products.filter((p) => p.categorySlug === category.slug);
  const filters = filtersFromSearchParams(query);
  const picture = categoryPicture(category);
  const isCameras = category.slug === cameraCategorySlug;
  const brand = isCameras && filters.brands.length === 1 ? filters.brands[0] : null;

  return (
    <>
      <section className="on-dark relative isolate overflow-hidden bg-ink">
        <Image src={picture.src} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-55" />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,8,8,0.85)_0%,rgba(8,8,8,0.35)_70%)]"
          aria-hidden="true"
        />
        <div className="shell flex min-h-[340px] flex-col justify-end pb-12 pt-20 lg:min-h-[420px] lg:pb-16">
          <nav aria-label="Fil d'Ariane" className="text-xs font-medium uppercase tracking-[0.12em] text-white/60">
            <Link href="/boutique" className="-my-2 inline-block py-2 hover:text-white">
              Boutique
            </Link>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <span className="text-white" aria-current="page">
              {category.name}
            </span>
          </nav>
          <h1 className="display-xl mt-5">
            {category.name}
            {brand && <span className="text-accent"> {brand}</span>}
          </h1>
          <p className="lead mt-4 max-w-xl text-white/80">{describe(category.name, category.description, settings.currency)}</p>
          <p className="eyebrow mt-6 text-accent">
            {inCategory.length > 0 ? pluralize(inCategory.length, "produit") : "Sélection en préparation"}
          </p>
          {isCameras && (
            <nav aria-label="Marques" className="mt-6 flex flex-wrap gap-2">
              {[null, ...cameraBrands].map((b) => (
                <Link
                  key={b ?? "toutes"}
                  href={b ? brandHref(b) : `/categorie/${category.slug}`}
                  aria-current={b === brand ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center border px-4 text-sm font-semibold transition-colors ${
                    b === brand ? "border-accent bg-accent text-ink" : "border-white/30 text-white hover:border-white"
                  }`}
                >
                  {b ?? "Toutes les marques"}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </section>

      <div className="shell pb-24 pt-8 lg:pb-32 lg:pt-10">
        <Catalog
          key={JSON.stringify(filters)}
          products={inCategory}
          categories={categories}
          activeCategory={category.slug}
          initialFilters={filters}
        />
      </div>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Boutique", item: `${SITE_URL}/boutique` },
            { "@type": "ListItem", position: 2, name: category.name, item: `${SITE_URL}/categorie/${category.slug}` },
          ],
        }}
      />
    </>
  );
}

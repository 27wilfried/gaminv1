import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Catalog from "@/components/Catalog";
import { categoryPicture } from "@/components/CategoryShowcase";
import JsonLd from "@/components/JsonLd";
import { fetchCategories, fetchCategory, fetchProducts, getSiteSettings } from "@/lib/api";
import { filtersFromSearchParams, hasActiveFilters } from "@/lib/catalog";
import { isGamingCategory } from "@/lib/gaming";
import { pluralize } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const revalidate = 60;

function describe(name: string, description: string, currency: string) {
  return description || `${name}: Entdecke unsere Auswahl an Spielkonsolen bei PLAYER ONE. Preise in ${currency}.`;
}

export async function generateMetadata({ params, searchParams }: PageProps<"/categorie/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [category, settings] = await Promise.all([fetchCategory(slug).catch(() => null), getSiteSettings()]);
  if (!category) return { title: "Kategorie nicht gefunden" };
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
  const gaming = isGamingCategory(category);

  return (
    <>
      <section className={`on-dark relative isolate overflow-hidden bg-ink ${gaming ? "category-product-hero" : ""}`}>
        {gaming && <Image src={picture.src} alt="" fill priority sizes="100vw" className="category-hero-backdrop" />}
        <Image src={picture.src} alt="" fill priority sizes="100vw" className={gaming ? "category-hero-image" : "-z-10 object-cover opacity-55"} />
        <div className={gaming ? "category-hero-shade" : "absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,8,8,0.85)_0%,rgba(8,8,8,0.35)_70%)]"} aria-hidden="true" />
        <div className="shell flex min-h-[340px] flex-col justify-end pb-12 pt-20 lg:min-h-[420px] lg:pb-16"><div className="category-product-hero-copy">
          <nav aria-label="Breadcrumb" className="text-xs font-medium uppercase tracking-[0.12em] text-white/60">
            <Link href="/boutique" className="-my-2 inline-block py-2 hover:text-white">
              Shop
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
          </h1>
          <p className="lead mt-4 max-w-xl text-white/80">{describe(category.name, category.description, settings.currency)}</p>
          <p className="eyebrow mt-6 text-accent">
            {inCategory.length > 0 ? pluralize(inCategory.length, "Produkt", "Produkte") : "Auswahl in Vorbereitung"}
          </p>
        </div>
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
            { "@type": "ListItem", position: 1, name: "Shop", item: `${SITE_URL}/boutique` },
            { "@type": "ListItem", position: 2, name: category.name, item: `${SITE_URL}/categorie/${category.slug}` },
          ],
        }}
      />
    </>
  );
}

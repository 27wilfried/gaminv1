import type { Metadata } from "next";
import CategoryShowcase from "@/components/CategoryShowcase";
import EditorialSection from "@/components/EditorialSection";
import FeaturedProducts from "@/components/FeaturedProducts";
import FinalCta from "@/components/FinalCta";
import HeroSlider from "@/components/HeroSlider";
import JsonLd from "@/components/JsonLd";
import { fetchCategories, fetchProducts, getSiteSettings } from "@/lib/api";
import { heroSlides } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { SITE_URL, addressLines, site } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = pageMetadata({
  title: `${site.name} — Appareils photo et accessoires`,
  absoluteTitle: true,
  description: site.description,
  path: "/",
  image: { url: heroSlides[0].image.src, alt: heroSlides[0].image.alt },
});

export default async function Home() {
  const [categories, products, settings] = await Promise.all([
    fetchCategories().catch(() => []),
    fetchProducts().catch(() => []),
    getSiteSettings(),
  ]);

  // Hero links point to real categories only; otherwise to the shop.
  const slugs = new Set(categories.map((c) => c.slug));
  const slides = heroSlides.map((slide) => ({
    ...slide,
    href:
      slide.cta.href ??
      (slide.cta.categorySlug && slugs.has(slide.cta.categorySlug)
        ? `/categorie/${slide.cta.categorySlug}`
        : "/boutique"),
  }));

  return (
    <>
      <h1 className="sr-only">
        {site.name} — appareils photo et accessoires pour photographes et créateurs
      </h1>
      <HeroSlider slides={slides} />
      <CategoryShowcase categories={categories} />
      <FeaturedProducts products={products} />
      <EditorialSection />
      <FinalCta />
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: site.name,
            url: SITE_URL,
            inLanguage: "fr-CH",
            potentialAction: {
              "@type": "SearchAction",
              target: `${SITE_URL}/boutique?q={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          },
          {
            "@context": "https://schema.org",
            "@type": "Store",
            name: site.name,
            url: SITE_URL,
            description: site.description,
            currenciesAccepted: settings.currency,
            ...(settings.email ? { email: settings.email } : {}),
            ...(settings.phone ? { telephone: settings.phone } : {}),
            ...(addressLines(settings).length
              ? {
                  address: {
                    "@type": "PostalAddress",
                    ...(settings.street ? { streetAddress: settings.street } : {}),
                    ...(settings.postalCode ? { postalCode: settings.postalCode } : {}),
                    ...(settings.city ? { addressLocality: settings.city } : {}),
                    ...(settings.country ? { addressCountry: settings.country } : {}),
                  },
                }
              : {}),
          },
        ]}
      />
    </>
  );
}

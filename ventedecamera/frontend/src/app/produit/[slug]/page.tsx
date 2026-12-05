import { containerDemo } from "@/lib/demo";
import PartnerBrands from "@/components/PartnerBrands";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckIcon, ReturnIcon, TruckIcon } from "@/components/Icons";
import JsonLd from "@/components/JsonLd";
import { ProductGrid } from "@/components/ProductCard";
import ProductFaq from "@/components/ProductFaq";
import ProductPurchasePanel from "@/components/ProductPurchasePanel";
import ProductReviews from "@/components/ProductReviews";
import SectionHeading from "@/components/SectionHeading";
import { fetchProduct, fetchProducts, fetchShippingSettings, getSiteSettings } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { SITE_URL, site } from "@/lib/site";
import type { Product } from "@/lib/types";

export const revalidate = 60;

const fullName = (p: Product) => [p.brand, p.name].filter(Boolean).join(" ");

function metaDescription(p: Product) {
  const text = p.description || `${fullName(p)} verfügbar bei ${site.name}.`;
  return text.length > 158 ? `${text.slice(0, 155).trimEnd()}…` : text;
}

export async function generateMetadata({ params }: PageProps<"/produit/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProduct(slug).catch(() => null);
  if (!product) return { title: "Produkt nicht gefunden" };
  return pageMetadata({
    title: fullName(product),
    description: metaDescription(product),
    path: `/produit/${product.slug}`,
    image: product.image ? { url: product.image, alt: fullName(product) } : undefined,
  });
}

const conditionLabels = { new: "Neu", refurbished: "Refurbished", used: "Gebraucht" } as const;
const schemaCondition = {
  new: "https://schema.org/NewCondition",
  refurbished: "https://schema.org/RefurbishedCondition",
  used: "https://schema.org/UsedCondition",
} as const;
const number = (value: number) => value.toLocaleString("fr-CH", { maximumFractionDigits: 1 });

/** Filled rows of the technical sheet, in reading order (codes last). */
function specRows(p: Product): [string, string][] {
  const s = p.specs;
  const dims = s && s.lengthCm && s.widthCm && s.heightCm ? `${number(s.lengthCm)} × ${number(s.widthCm)} × ${number(s.heightCm)} cm` : "";
  const rows: [string, string][] = [
    ["Marke", p.brand],
    ["Konsolentyp", s?.deviceType ?? ""],
    ["Auflösung", s?.resolution ?? ""],
    ["Konnektivität", s?.connectivity ?? ""],
    ["Farbe", s?.color ?? ""],
    ["Gewicht", s?.weightGrams ? `${number(s.weightGrams)} g` : ""],
    ["Masse (L × B × H)", dims],
    ["Garantie", s?.warranty ?? ""],
    ["Zustand", s ? conditionLabels[s.condition] : ""],
    ["EAN / GTIN", p.gtin],
    ["Herstellerreferenz", p.mpn],
    ["Artikelnummer", p.sku],
  ];
  return rows.filter(([, value]) => value);
}

const schemaAvailability: Record<Product["stock"], string> = {
  in_stock: "https://schema.org/InStock",
  low_stock: "https://schema.org/LimitedAvailability",
  preorder: "https://schema.org/PreOrder",
  out_of_stock: "https://schema.org/OutOfStock",
};

export default async function ProductPage({ params }: PageProps<"/produit/[slug]">) {
  const { slug } = await params;
  const product = await fetchProduct(slug);
  if (!product) notFound();

  const [allProducts, shipping, settings] = await Promise.all([
    fetchProducts().catch(() => [] as Product[]),
    fetchShippingSettings().catch(() => null),
    getSiteSettings(),
  ]);

  const accessories = product.accessories ?? [];
  const shown = new Set([product.slug, ...accessories.map((a) => a.slug)]);
  const others = allProducts.filter((p) => !shown.has(p.slug) && p.stock !== "out_of_stock");
  const similar = others.filter((p) => p.categorySlug === product.categorySlug).slice(0, 4);
  const complementary = others.filter((p) => p.categorySlug !== product.categorySlug).slice(0, 4);

  const threshold = shipping ? Number(shipping.free_shipping_threshold) : null;
  const fee = shipping ? Number(shipping.shipping_fee) : null;
  const shippingText =
    threshold !== null && fee !== null
      ? fee === 0
        ? "Kostenlose Lieferung."
        : `Lieferung ${formatPrice(fee, settings.currency)}, kostenlos ab ${formatPrice(threshold, settings.currency)} Einkauf.`
      : "Versandkosten werden im Warenkorb berechnet.";

  const specs = specRows(product);
  const s = product.specs;
  const paragraphs = product.longDescription?.length ? product.longDescription : [];
  const highlights = product.highlights ?? [];

  const header = (
    <div>
      <nav aria-label="Breadcrumb" className="text-xs font-medium uppercase tracking-[0.12em] text-muted">
        <Link href="/boutique" className="-my-2 inline-block py-2 hover:text-ink">
          Shop
        </Link>
        <span className="mx-2" aria-hidden="true">
          /
        </span>
        <Link href={`/categorie/${product.categorySlug}`} className="-my-2 inline-block py-2 hover:text-ink">
          {product.category}
        </Link>
      </nav>
           {product.brand && <p className="eyebrow mt-8 text-muted">{product.brand}</p>}
      <h1 className={`display-md ${product.brand ? "mt-3" : "mt-8"}`}>{product.name}</h1>
      {product.description && <p className="mt-5 leading-relaxed text-muted">{product.description}</p>}
      <a href="#titre-caracteristiques" className="mt-4 inline-block text-sm underline underline-offset-4 hover:text-ink">
        Garantiebedingungen &amp; Herstellerangaben
      </a>
      {(product.sku || product.mpn || product.gtin) && (
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
          {product.sku && <span>Artikelnr.: <span className="font-medium text-ink">{product.sku}</span></span>}
          {product.mpn && <span>Herstellernr.: <span className="font-medium text-ink">{product.mpn}</span></span>}
          {product.gtin && <span>EAN/GTIN: <span className="font-medium text-ink">{product.gtin}</span></span>}
        </p>
      )}
    </div>
  );

  const footer = containerDemo ? <p className="mt-8 rounded-xl bg-cream p-5 text-sm leading-7">Produkt und Preise sind fiktive Demo-Angaben. Echtes Bild zur Illustration, ohne Bezug zu einem verkauften Artikel. Lieferbedingungen gelten erst für ein echtes Angebot. Der Warenkorb kann getestet werden; es werden keine Bestellungen oder Zahlungen übermittelt.</p> : (
    <ul className="mt-10 divide-y divide-line border-y border-line text-sm">
      <ServiceRow icon={<TruckIcon className="h-5 w-5" />} title="Lieferung">
        {shippingText}{" "}
        <Link href="/livraison" className="underline underline-offset-4 hover:text-ink">
          Mehr erfahren
        </Link>
      </ServiceRow>
      <ServiceRow icon={<CheckIcon className="h-5 w-5" />} title="Sofortige Bestätigung">
        PDF-Bestellübersicht deiner Bestellung geht sofort nach Abschluss per E-Mail an dich raus.
      </ServiceRow>
      <ServiceRow icon={<ReturnIcon className="h-5 w-5" />} title="Rückgabe">
        <Link href="/retours" className="underline underline-offset-4 hover:text-ink">
          Rückgabe- und Erstattungsbedingungen
        </Link>
      </ServiceRow>
    </ul>
  );

  return (
    <div>
      <div className="shell pb-20 pt-8 lg:pb-28 lg:pt-12">
        <ProductPurchasePanel product={product} header={header} footer={footer} />
      </div>

      {accessories.length > 0 && (
        <section aria-labelledby="titre-accessoires" className="border-t border-line">
          <div className="shell py-20 lg:py-28">
            <SectionHeading
              id="titre-accessoires"
              eyebrow="Zubehör"
              title="Kompatibles Zubehör."
              link={{ href: "/categorie/accessoires", label: "Alle Zubehör-Artikel" }}
            />
            <div className="mt-10">
              <ProductGrid products={accessories} />
            </div>
          </div>
        </section>
      )}

      {(paragraphs.length > 0 || highlights.length > 0) && (
        <section aria-labelledby="titre-description" className="border-t border-line">
          <div className="shell grid gap-12 py-20 lg:grid-cols-[1fr_1fr] lg:gap-24 lg:py-28">
            <div>
              <p className="eyebrow flex items-center gap-3 text-muted">
                <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
                Beschreibung
              </p>
              <h2 id="titre-description" className="display-md mt-4">
                Im Detail.
              </h2>
              <div className="mt-8 space-y-5 text-[17px] leading-relaxed text-[#c9c6c0]">
                {paragraphs.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
            </div>
            {highlights.length > 0 && (
              <div className="lg:pt-16">
                <h3 className="field-label">Highlights</h3>
                <ul className="mt-4 border-t border-line">
                  {highlights.map((point) => (
                    <li key={point} className="flex items-start gap-4 border-b border-line py-4">
                      <span className="mt-2 h-2 w-2 shrink-0 bg-accent" aria-hidden="true" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {specs.length > 0 && (
        <section aria-labelledby="titre-caracteristiques" className="border-t border-line">
          <div className="shell grid gap-10 py-20 lg:grid-cols-[1fr_2fr] lg:gap-24 lg:py-28">
            <div>
              <p className="eyebrow flex items-center gap-3 text-muted">
                <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
                Technische Daten
              </p>
              <h2 id="titre-caracteristiques" className="display-md mt-4">
                Details.
              </h2>
            </div>
            <dl className="grid border-t border-line sm:grid-cols-2 sm:gap-x-12">
              {specs.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-6 border-b border-line py-4">
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="text-right font-medium tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {!containerDemo && product.faq && product.faq.length > 0 && (
        <section aria-labelledby="titre-faq" className="bg-cream">
          <div className="shell grid gap-10 py-20 lg:grid-cols-[1fr_2fr] lg:gap-24 lg:py-28">
            <div>
              <h2 id="titre-faq" className="display-md">
                Häufige Fragen.
              </h2>
              <p className="mt-4 text-muted">
                Noch eine Frage?{" "}
                <Link href="/contact" className="text-ink underline underline-offset-4">
                  Schreib uns
                </Link>
                .
              </p>
            </div>
            <ProductFaq items={product.faq} />
          </div>
        </section>
      )}

      {!containerDemo && <ProductReviews />}

      {(similar.length > 0 || complementary.length > 0) && (
        <section aria-label="Verwandte Produkte" className="border-t border-line">
          <div className="shell space-y-20 py-20 lg:space-y-28 lg:py-28">
            {similar.length > 0 && (
              <div>
                <SectionHeading
                  eyebrow={product.category}
                  title="Aus der gleichen Kategorie."
                  link={{ href: `/categorie/${product.categorySlug}`, label: `${product.category} ansehen` }}
                />
                <div className="mt-10">
                  <ProductGrid products={similar} />
                </div>
              </div>
            )}
            {complementary.length > 0 && (
              <div>
                <SectionHeading eyebrow="Noch mehr entdecken" title="Vervollständige dein Setup." />
                <div className="mt-10">
                  <ProductGrid products={complementary} />
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <PartnerBrands />

      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            description: product.description || undefined,
            image: [product.image, ...(product.gallery ?? [])].filter(Boolean),
            sku: product.sku || product.slug,
            ...(product.gtin ? { gtin: product.gtin } : {}),
            ...(product.mpn ? { mpn: product.mpn } : {}),
            ...(s?.color ? { color: s.color } : {}),
            ...(s?.weightGrams ? { weight: { "@type": "QuantitativeValue", value: s.weightGrams, unitCode: "GRM" } } : {}),
            ...(s?.lengthCm ? { depth: { "@type": "QuantitativeValue", value: s.lengthCm, unitCode: "CMT" } } : {}),
            ...(s?.widthCm ? { width: { "@type": "QuantitativeValue", value: s.widthCm, unitCode: "CMT" } } : {}),
            ...(s?.heightCm ? { height: { "@type": "QuantitativeValue", value: s.heightCm, unitCode: "CMT" } } : {}),
            category: product.category,
            ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
            offers: {
              "@type": "Offer",
              url: `${SITE_URL}/produit/${product.slug}`,
              priceCurrency: settings.currency,
              price: product.price.toFixed(2),
              availability: schemaAvailability[product.stock] ?? schemaAvailability.in_stock,
              itemCondition: schemaCondition[s?.condition ?? "new"],
              seller: { "@type": "Organization", name: site.name },
              // Google Merchant Center also reads these two from the offer.
              hasMerchantReturnPolicy: {
                "@type": "MerchantReturnPolicy",
                applicableCountry: "CH",
                returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
                merchantReturnDays: 14,
                returnMethod: "https://schema.org/ReturnByMail",
                returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
              },
              shippingDetails: {
                "@type": "OfferShippingDetails",
                shippingRate: { "@type": "MonetaryAmount", value: 0, currency: settings.currency },
                shippingDestination: { "@type": "DefinedRegion", addressCountry: "CH" },
                deliveryTime: {
                  "@type": "ShippingDeliveryTime",
                  handlingTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 2, unitCode: "DAY" },
                  transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 4, unitCode: "DAY" },
                },
              },
            },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Shop", item: `${SITE_URL}/boutique` },
              {
                "@type": "ListItem",
                position: 2,
                name: product.category,
                item: `${SITE_URL}/categorie/${product.categorySlug}`,
              },
              { "@type": "ListItem", position: 3, name: product.name, item: `${SITE_URL}/produit/${product.slug}` },
            ],
          },
        ]}
      />
    </div>
  );
}

function ServiceRow({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4 py-4">
      <span className="mt-0.5">{icon}</span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 leading-relaxed text-muted">{children}</p>
      </div>
    </li>
  );
}
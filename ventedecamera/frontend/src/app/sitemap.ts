import type { MetadataRoute } from "next";
import { fetchCategories, fetchProducts } from "@/lib/api";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

const staticPages = [
  { path: "/", priority: 1 },
  { path: "/boutique", priority: 0.9 },
  { path: "/a-propos", priority: 0.5 },
  { path: "/contact", priority: 0.5 },
  { path: "/livraison", priority: 0.4 },
  { path: "/lieferablauf", priority: 0.4 },
  { path: "/retours", priority: 0.3 },
  { path: "/cgv", priority: 0.2 },
  { path: "/confidentialite", priority: 0.2 },
  { path: "/mentions-legales", priority: 0.2 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([
    fetchCategories().catch(() => []),
    fetchProducts().catch(() => []),
  ]);

  return [
    ...staticPages.map((p) => ({ url: `${SITE_URL}${p.path}`, priority: p.priority })),
    ...categories.map((c) => ({ url: `${SITE_URL}/categorie/${c.slug}`, priority: 0.8 })),
    ...products.map((p) => ({
      url: `${SITE_URL}/produit/${p.slug}`,
      priority: 0.7,
      images: p.image ? [p.image] : undefined,
    })),
  ];
}

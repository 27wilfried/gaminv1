import type { Metadata } from "next";
import HeroConceptOne from "@/components/HeroConceptOne";
import FeaturedProducts from "@/components/FeaturedProducts";
import { fetchProducts, fetchCategories, fetchProduct } from "@/lib/api";
import { gamingImage, isGamingProduct } from "@/lib/gaming";
import { pageMetadata } from "@/lib/seo";
export const revalidate = 60;
export const metadata: Metadata = pageMetadata({ title: "PLAYER ONE — Deine nächste Konsole beginnt hier", absoluteTitle: true, description: "Entdecke die Welten von PlayStation, Xbox und Nintendo. Wähle deine Konsole – neu oder refurbished – und bereite deine nächste Runde vor.", path: "/", image: { url: gamingImage.src, alt: gamingImage.alt } });
export default async function Home() {
 const [listed,categories] = await Promise.all([fetchProducts().catch(() => []),fetchCategories().catch(() => [])]);
 const products = await Promise.all(listed.filter(isGamingProduct).slice(0,12).map(async product => await fetchProduct(product.slug).catch(() => null) ?? {...product,hasOptions:true}));
 return <><HeroConceptOne /><FeaturedProducts products={products} categories={categories} /></>;
}

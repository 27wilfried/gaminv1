import type { Category, Product } from "./types";
export const isContainer = (p: Pick<Product, "name" | "category" | "categorySlug">) => /\b(conteneurs?|containers?)\b/i.test(`${p.name} ${p.category} ${p.categorySlug.replaceAll("-", " ")}`);
export const isContainerCategory = (c: Category) => /\b(conteneurs?|containers?)\b/i.test(`${c.name} ${c.slug.replaceAll("-", " ")}`);
// Real editorial photographs; sources and license recorded in public/images/containers/CREDITS.md.
export const containerImage = { src: "/images/containers/port-aerial.jpg", alt: "Bei Sonnenuntergang gestapelte Container im Hafen von Philadelphia" };
export const containerSlides = [
  {
    image: containerImage,
    eyebrow: "Lagern. Transportieren. Neu denken.",
    title: ["Dein Projekt.", "Dein Container."],
    text: "Mehr Platz. Neue Möglichkeiten. Finde den Container, der zu deinem Bedarf passt.",
    cta: { label: "Katalog entdecken" },
    href: "/boutique",
    credit: { label: "8 K / Pexels", href: "https://www.pexels.com/photo/storage-of-many-cargo-containers-in-bright-sunshine-6572479/" },
  },
  {
    image: { src: "/images/containers/cargo-harbor.jpg", alt: "Frachtschiff am Kai und Container im Hafen" },
    eyebrow: "Dein Bedarf, unser Ausgangspunkt",
    title: ["Denk gross.", "Gestalte deinen Raum."],
    text: "Lagerung, Transport oder Ausbau: Beschreibe deinen Verwendungszweck, die gesuchten Masse und dein Ziel.",
    cta: { label: "Katalog entdecken" },
    href: "/boutique",
    credit: { label: "lucas hegaard / Pexels", href: "https://www.pexels.com/photo/cargo-ship-docked-at-harbor-with-containers-29106007/" },
  },
] satisfies import("@/components/HeroSlider").ResolvedHeroSlide[];

import type { Category, Product } from "./types";
export const isGamingProduct = (product: Pick<Product, "name" | "category" | "categorySlug">) => /playstation|xbox|nintendo|console/i.test(`${product.name} ${product.category} ${product.categorySlug}`);
export const isGamingCategory = (category: Category) => /playstation|xbox|nintendo|console/i.test(`${category.name} ${category.slug}`);
export const gamingImage = { src: "/images/gaming/playstation.jpg", alt: "Console PlayStation 5 et sa manette" };
export const platforms = [
 { name: "PlayStation", slug: "playstation", image: "/images/gaming/playstation.jpg", label: "Des aventures qui marquent.", color: "#7568ff" },
 { name: "Xbox", slug: "xbox", image: "/images/gaming/xbox.jpg", label: "Votre prochain terrain de jeu.", color: "#b5ef5c" },
 { name: "Nintendo", slug: "nintendo", image: "/images/gaming/nintendo.jpg", label: "Le plaisir de jouer ensemble.", color: "#ff758c" },
];

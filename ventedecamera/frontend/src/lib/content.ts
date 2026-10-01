/**
 * Contenus éditoriaux de Numérique Photo (hero, visuels de sections).
 *
 * ⚠ IMAGES DE DÉMONSTRATION — toutes les photos ci-dessous proviennent
 * d'Unsplash (licence Unsplash, usage commercial autorisé) et servent de
 * visuels temporaires en attendant les photos définitives de la marque.
 * Pour les remplacer, modifiez uniquement ce fichier : aucun composant ne
 * contient d'URL d'image en dur. Les visuels de catégories peuvent aussi être
 * téléversés directement dans l'admin Django (champ « image » de la catégorie),
 * qui prime alors sur la valeur de secours définie ici.
 */

export type Picture = { src: string; alt: string };

function unsplash(id: string, width: number): string {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=75`;
}

export type HeroSlide = {
  image: Picture;
  eyebrow: string;
  title: [string, string];
  text: string;
  cta: {
    label: string;
    /** Category slug — the link falls back to the shop if the category doesn't exist. */
    categorySlug?: string;
    href?: string;
  };
};

export const heroSlides: HeroSlide[] = [
  {
    image: {
      src: unsplash("1519183071298-a2962feb14f4", 2000),
      alt: "Appareil photo reflex professionnel posé dans la pénombre, objectif zoom monté",
    },
    eyebrow: "Numérique Photo · Collection 01",
    title: ["Voyez plus.", "Créez mieux."],
    text: "L'équipement qui accompagne votre créativité.",
    cta: { label: "Découvrir les appareils", categorySlug: "appareils-photo" },
  },
  {
    image: {
      src: unsplash("1512790182412-b19e6d62bc39", 2000),
      alt: "Gros plan sur la lentille frontale d'un objectif cinéma 85 mm",
    },
    eyebrow: "Accessoires",
    title: ["Chaque détail", "compte."],
    text: "Les accessoires qui accompagnent votre appareil photo.",
    cta: { label: "Voir les accessoires", categorySlug: "accessoires" },
  },
  {
    image: {
      src: unsplash("1492691527719-9d1e07e534b4", 2000),
      alt: "Photographe cadrant un paysage de montagnes au-dessus d'une mer de nuages",
    },
    eyebrow: "Photographes · Créateurs",
    title: ["Votre vision.", "Votre équipement."],
    text: "Du premier déclic au dernier réglage, un matériel qui vous suit partout.",
    cta: { label: "Explorer la boutique", href: "/boutique" },
  },
];

/** Fallback visuals for categories that have no image uploaded in the admin. */
export const categoryImages: Record<string, Picture> = {
  "appareils-photo": {
    src: unsplash("1520390138845-fd2d229dd553", 1400),
    alt: "Mains tenant un appareil photo reflex équipé d'un objectif lumineux",
  },
  objectifs: {
    src: unsplash("1617005082133-548c4dd27f35", 1000),
    alt: "Objectif zoom grand-angle posé à la verticale",
  },
  eclairage: {
    src: unsplash("1471341971476-ae15ff5dd4ea", 1000),
    alt: "Studio photo équipé de boîtes à lumière et de flashs",
  },
  video: {
    src: unsplash("1589872307379-0ffdf9829123", 1000),
    alt: "Caméra de cinéma sur cage avec moniteur et accessoires",
  },
  accessoires: {
    src: unsplash("1590602847861-f357a9332bbc", 1000),
    alt: "Microphone de studio monté sur un bras articulé",
  },
};

export const defaultCategoryImage: Picture = {
  src: unsplash("1516035069371-29a1b244cc32", 1000),
  alt: "Boîtier photo et objectifs posés sur une table sombre",
};

export const editorialImage: Picture = {
  src: unsplash("1502982720700-bfff97f2ecac", 1600),
  alt: "Appareil photo reflex et téléobjectif à bague rouge sur fond noir",
};

export const aboutImages = {
  hero: {
    src: unsplash("1542567455-cd733f23fbb1", 2000),
    alt: "Photographe cadrant son sujet, appareil reflex devant le visage",
  },
  street: {
    src: unsplash("1493863641943-9b68992a8d07", 1400),
    alt: "Photographe de rue en pleine prise de vue dans une avenue animée",
  },
  still: {
    src: unsplash("1510127034890-ba27508e9f1c", 1400),
    alt: "Appareil photo compact expert posé à côté de tirages en noir et blanc",
  },
} satisfies Record<string, Picture>;

export const contactImage: Picture = {
  src: unsplash("1452780212940-6f5c0d14d848", 1200),
  alt: "Appareil photo hybride sur fond clair",
};

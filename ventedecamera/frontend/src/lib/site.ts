/**
 * Identité de Numérique Photo côté frontend.
 *
 * Les coordonnées (adresse, téléphone, e-mail, raison sociale, IDE), le slogan
 * et la devise se modifient dans l'admin Django, « Coordonnées et devise », et
 * sont lus via getSiteSettings() (lib/api.ts). Une valeur vide est masquée sur
 * les pages commerciales et remplacée par « [À compléter] » dans les pages
 * légales (voir `pending()`).
 */
import type { SiteSettings } from "./types";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://127.0.0.1:4321").replace(/\/$/, "");

export const site = {
  name: "Numérique Photo",
  description:
    "Appareils photo Canon, Fujifilm, Sony, Nikon et Panasonic, et leurs accessoires : le matériel des photographes et créateurs de contenu, sélectionné par Numérique Photo.",
  domain: "numeriquephoto.ch",
  locale: "fr_CH",
};

/** Camera brands shown under « Appareils photo » in the menu, in the client's
 * order. Each links to the category filtered on that brand; the admin's brand
 * list is the same (backend catalog/models.py → CAMERA_BRANDS). */
export const cameraCategorySlug = "appareils-photo";
export const cameraBrands = ["Canon", "Fujifilm", "Sony", "Nikon", "Panasonic"];

export function brandHref(brand: string): string {
  return `/categorie/${cameraCategorySlug}?marques=${encodeURIComponent(brand)}`;
}

/** Used only when the API is unreachable: coordinates stay hidden rather than
 * showing possibly outdated values. */
export const defaultSiteSettings: SiteSettings = {
  tagline: "Votre équipement. Votre vision.",
  legalName: null,
  uid: null,
  street: null,
  postalCode: null,
  city: null,
  country: null,
  email: null,
  phone: null,
  openingHours: null,
  currency: "CHF",
};

/** The filled-in address lines: « Rue du Lac 1 », « 1000 Lausanne », « Suisse ». */
export function addressLines(settings: SiteSettings): string[] {
  const locality = [settings.postalCode, settings.city].filter(Boolean).join(" ");
  if (!settings.street && !locality) return [];
  return [settings.street, locality, settings.country].filter((line): line is string => !!line);
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

const currencyNames: Record<string, string> = { CHF: "francs suisses", EUR: "euros" };

/** « francs suisses (CHF) » */
export function currencyName(currency: string): string {
  const name = currencyNames[currency];
  return name ? `${name} (${currency})` : currency;
}

/** The value, or a clearly identifiable placeholder for legal pages. */
export function pending(value: string | null, label: string): string {
  return value ?? `[À compléter : ${label}]`;
}

export const mainNav = [
  { href: "/boutique", label: "Boutique" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
];

export const infoLinks = [
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
  { href: "/livraison", label: "Livraison" },
  { href: "/cgv", label: "Conditions générales" },
];

export const legalLinks = [
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/confidentialite", label: "Confidentialité" },
  { href: "/retours", label: "Retours & remboursements" },
];

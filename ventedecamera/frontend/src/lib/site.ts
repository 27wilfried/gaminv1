/**
 * Identité de PLAYER ONE côté frontend.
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
  name: "PLAYER ONE",
  description:
    "Dein Gaming-Universum: PlayStation-, Xbox- und Nintendo-Konsolen, neu und refurbished. Finde deine nächste Art zu spielen.",
  domain: new URL(SITE_URL).host,
  locale: "de_CH",
};

/** Used only when the API is unreachable: coordinates stay hidden rather than
 * showing possibly outdated values. */
export const defaultSiteSettings: SiteSettings = {
  tagline: "Deine Konsole. Dein Universum.",
  legalName: null,
  uid: null,
  registryCourt: null,
  registryNumber: null,
  euid: null,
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

const currencyNames: Record<string, string> = { CHF: "Schweizer Franken", EUR: "Euro" };

/** « francs suisses (CHF) » */
export function currencyName(currency: string): string {
  const name = currencyNames[currency];
  return name ? `${name} (${currency})` : currency;
}

/** The value, or a clearly identifiable placeholder for legal pages. */
export function pending(value: string | null, label: string): string {
  return value ?? `[Zu ergänzen: ${label}]`;
}

export const mainNav = [
  { href: "/boutique", label: "Katalog" },
  { href: "/a-propos", label: "Über uns" },
  { href: "/contact", label: "Kontakt" },
];

export const infoLinks = [
  { href: "/a-propos", label: "Über uns" },
  { href: "/contact", label: "Kontakt" },
  { href: "/lieferablauf", label: "Lieferablauf" },
  { href: "/livraison", label: "Versand & Zahlung" },
];

/** Footnote column « Rechtliche Informationen » — links to the legal pages. */
export const legalInfoLinks = [
  { href: "/lieferablauf", label: "Lieferablauf" },
  { href: "/mentions-legales", label: "Impressum" },
  { href: "/confidentialite", label: "Datenschutz" },
  { href: "/cgv", label: "AGB" },
  { href: "/retours", label: "Rückgaben & Erstattungen" },
  { href: "/livraison", label: "Versand & Zahlung" },
];

export const legalLinks = [
  { href: "/mentions-legales", label: "Impressum" },
  { href: "/confidentialite", label: "Datenschutz" },
  { href: "/retours", label: "Rückgaben & Erstattungen" },
];

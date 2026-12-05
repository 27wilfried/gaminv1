import type { StockCode } from "./types";

/** Swiss price format, deterministic on server and client: « CHF 1’299.00 ».
 * The currency is the one set in the admin — client components get it from
 * useFormatPrice() (lib/currency.tsx), server components from getSiteSettings(). */
export function formatPrice(value: number, currency: string): string {
  const [int, dec] = Math.abs(value).toFixed(2).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, "’");
  return `${value < 0 ? "−" : ""}${currency} ${grouped}.${dec}`;
}

/** Discount in whole percent, or null when there is no real discount. */
export function discountPercent(price: number, compareAt: number | null): number | null {
  if (!compareAt || compareAt <= price) return null;
  const pct = Math.round((1 - price / compareAt) * 100);
  return pct > 0 ? pct : null;
}

export const stockLabels: Record<StockCode, string> = {
  in_stock: "Auf Lager",
  low_stock: "Begrenzter Lagerbestand",
  preorder: "Vorbestellung",
  out_of_stock: "Ausverkauft",
};

export function isPurchasable(stock: StockCode): boolean {
  return stock !== "out_of_stock";
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count > 1 ? plural : singular}`;
}

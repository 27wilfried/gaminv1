/** Catalog filter state, shared by the server pages (initial state from the
 * URL) and the client Catalog component. */

export const sortOptions = [
  { value: "pertinence", label: "Relevanz" },
  { value: "nouveautes", label: "Neuheiten" },
  { value: "prix-croissant", label: "Preis aufsteigend" },
  { value: "prix-decroissant", label: "Preis absteigend" },
  { value: "nom", label: "Name (A–Z)" },
] as const;

export type SortValue = (typeof sortOptions)[number]["value"];

export type CatalogFilters = {
  q: string;
  brands: string[];
  min: string;
  max: string;
  available: boolean;
  promo: boolean;
  sort: SortValue;
};

export const emptyFilters: CatalogFilters = {
  q: "",
  brands: [],
  min: "",
  max: "",
  available: false,
  promo: false,
  sort: "pertinence",
};

/** Reads the shareable URL parameters (same names as written by `toSearchString`). */
export function filtersFromSearchParams(params: Record<string, string | string[] | undefined>): CatalogFilters {
  const one = (key: string) => {
    const v = params[key];
    return (Array.isArray(v) ? v[0] : v) ?? "";
  };
  const sort = one("tri");
  return {
    q: one("q").slice(0, 100),
    brands: one("marques") ? one("marques").split(",").filter(Boolean) : [],
    min: /^\d+$/.test(one("prix_min")) ? one("prix_min") : "",
    max: /^\d+$/.test(one("prix_max")) ? one("prix_max") : "",
    available: one("dispo") === "1",
    promo: one("promo") === "1",
    sort: sortOptions.some((o) => o.value === sort) ? (sort as SortValue) : "pertinence",
  };
}

export function toSearchString(f: CatalogFilters): string {
  const params = new URLSearchParams();
  if (f.q.trim()) params.set("q", f.q.trim());
  if (f.brands.length) params.set("marques", f.brands.join(","));
  if (f.min) params.set("prix_min", f.min);
  if (f.max) params.set("prix_max", f.max);
  if (f.available) params.set("dispo", "1");
  if (f.promo) params.set("promo", "1");
  if (f.sort !== "pertinence") params.set("tri", f.sort);
  const s = params.toString();
  return s ? `?${s}` : "";
}

/** True when the URL carries filters — such pages are not indexed (canonical is the unfiltered page). */
export function hasActiveFilters(f: CatalogFilters): boolean {
  return toSearchString(f) !== "";
}

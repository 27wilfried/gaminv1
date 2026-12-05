"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { emptyFilters, sortOptions, toSearchString, type CatalogFilters, type SortValue } from "@/lib/catalog";
import { useCurrency } from "@/lib/currency";
import { pluralize } from "@/lib/format";
import type { Category, Product } from "@/lib/types";
import { ArrowRightIcon, CloseIcon, FilterIcon, SearchIcon } from "./Icons";
import { ProductGrid } from "./ProductCard";

const PAGE_SIZE = 12;

/** Lower-case, accent-free text, so « eclairage » finds « Éclairage ». */
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export default function Catalog({
  products,
  categories,
  activeCategory,
  initialFilters,
}: {
  products: Product[];
  categories: Category[];
  /** Slug of the category page, or undefined on the full shop. */
  activeCategory?: string;
  initialFilters: CatalogFilters;
}) {
  const [filters, setFilters] = useState<CatalogFilters>(initialFilters);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [drawerOpen, setDrawerOpen] = useState(false);

  function update(patch: Partial<CatalogFilters>) {
    setFilters((f) => ({ ...f, ...patch }));
    setVisible(PAGE_SIZE);
  }
  function reset() {
    setFilters((f) => ({ ...emptyFilters, sort: f.sort }));
    setVisible(PAGE_SIZE);
  }

  // Keep the URL shareable without triggering a navigation.
  useEffect(() => {
    const url = `${window.location.pathname}${toSearchString(filters)}`;
    if (url !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [filters]);

  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  const brands = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) if (p.brand) counts.set(p.brand, (counts.get(p.brand) ?? 0) + 1);
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0], "fr"));
  }, [products]);

  const hasPromos = useMemo(() => products.some((p) => p.compareAtPrice), [products]);

  const filtered = useMemo(() => {
    const q = normalize(filters.q.trim());
    const terms = q.split(/\s+/).filter(Boolean);
    const min = filters.min ? Number(filters.min) : null;
    const max = filters.max ? Number(filters.max) : null;

    const list = products.filter((p) => {
      if (filters.brands.length && !filters.brands.includes(p.brand)) return false;
      if (min !== null && p.price < min) return false;
      if (max !== null && p.price > max) return false;
      if (filters.available && !(p.stock === "in_stock" || p.stock === "low_stock")) return false;
      if (filters.promo && !p.compareAtPrice) return false;
      if (terms.length) {
        const haystack = normalize(`${p.name} ${p.brand} ${p.category} ${p.description}`);
        if (!terms.every((t) => haystack.includes(t))) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (filters.sort) {
      case "nouveautes":
        sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      case "prix-croissant":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "prix-decroissant":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "nom":
        sorted.sort((a, b) => a.name.localeCompare(b.name, "fr"));
        break;
      default:
        if (terms.length) {
          // Name matches first when searching.
          const inName = (p: Product) => (terms.every((t) => normalize(`${p.brand} ${p.name}`).includes(t)) ? 0 : 1);
          sorted.sort((a, b) => inName(a) - inName(b));
        }
    }
    return sorted;
  }, [products, filters]);

  const activeCount =
    filters.brands.length +
    (filters.min ? 1 : 0) +
    (filters.max ? 1 : 0) +
    (filters.available ? 1 : 0) +
    (filters.promo ? 1 : 0) +
    (filters.q.trim() ? 1 : 0);

  const shown = filtered.slice(0, visible);

  const panel = (
    <FilterPanel
      filters={filters}
      brands={brands}
      hasPromos={hasPromos}
      activeCount={activeCount}
      onChange={update}
      onReset={reset}
    />
  );

  return (
    <div>
      {/* Category navigation */}
      <nav aria-label="Kategorien" className="-mx-4 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:px-0">
        <ul className="flex min-w-max gap-2 border-b border-line pb-6">
          <CategoryChip href="/boutique" active={!activeCategory}>
            Alle
          </CategoryChip>
          {categories.map((c) => (
            <CategoryChip key={c.slug} href={`/categorie/${c.slug}`} active={activeCategory === c.slug}>
              {c.name}
            </CategoryChip>
          ))}
        </ul>
      </nav>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 py-6 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="btn btn-outline min-h-11 px-4 py-2.5 lg:hidden"
            aria-haspopup="dialog"
          >
            <FilterIcon className="h-4 w-4" />
            Filter{activeCount > 0 ? ` (${activeCount})` : ""}
          </button>
          <p className="whitespace-nowrap text-sm text-muted max-[379px]:sr-only" aria-live="polite">
            {pluralize(filtered.length, "Produkt", "Produkte")}
          </p>
        </div>
        <label className="flex items-center gap-3 text-sm">
          <span className="hidden text-muted sm:inline">Sortieren</span>
          <span className="relative">
            <select
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value as SortValue })}
              className="field min-h-11 appearance-none py-2.5 pl-4 pr-10 text-sm font-medium"
              aria-label="Produkte sortieren"
            >
              {sortOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <svg
              viewBox="0 0 24 24"
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        </label>
      </div>

      <div className="grid gap-12 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-14">
        <aside className="hidden lg:block" aria-label="Filter">
          <div className="sticky top-28">{panel}</div>
        </aside>

        <div>
          {products.length === 0 ? (
            <EmptyState
              title="Diese Auswahl wird bald erweitert."
              text="Die Produkte dieser Kategorie gehen gerade online. Stöber im Rest des Shops oder schreib uns bei einer konkreten Anfrage."
              action={
                <div className="flex flex-wrap gap-3">
                  {activeCategory && (
                    <Link href="/boutique" className="btn btn-dark">
                      Ganzer Shop
                    </Link>
                  )}
                  <Link href="/contact" className="btn btn-outline">
                    Kontaktiere uns
                  </Link>
                </div>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="Keine Produkte gefunden"
              text="Erhöhe dein Budget, entferne einen Filter oder probier einen anderen Suchbegriff."
              action={
                <button type="button" onClick={reset} className="btn btn-dark">
                  Filter zurücksetzen
                </button>
              }
            />
          ) : (
            <>
              <ProductGrid products={shown} columns={4} priorityCount={4} />
              {filtered.length > shown.length && (
                <div className="mt-16 flex flex-col items-center gap-4">
                  <p className="text-sm text-muted">
                    {shown.length} von {filtered.length} Produkten
                  </p>
                  <div className="h-[2px] w-48 bg-line" aria-hidden="true">
                    <div className="h-full bg-ink" style={{ width: `${(shown.length / filtered.length) * 100}%` }} />
                  </div>
                  <button
                    type="button"
                    onClick={() => setVisible((v) => v + PAGE_SIZE)}
                    className="btn btn-outline mt-2"
                  >
                    Mehr Produkte anzeigen
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile / tablet filter drawer */}
      <div
        className={`fixed inset-0 z-[60] lg:hidden ${drawerOpen ? "" : "pointer-events-none"}`}
        aria-hidden={!drawerOpen}
        inert={!drawerOpen}
      >
        <div
          className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${drawerOpen ? "opacity-100" : "opacity-0"}`}
          onClick={() => setDrawerOpen(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter"
          className={`absolute inset-y-0 left-0 flex w-full max-w-sm flex-col bg-[#191a1e] transition-transform duration-[400ms] ease-premium ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-line px-4">
            <p className="eyebrow">Filter</p>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="inline-flex h-11 w-11 items-center justify-center"
              aria-label="Filter schliessen"
            >
              <CloseIcon className="h-6 w-6" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-6">{panel}</div>
          <div className="border-t border-line p-4">
            <button type="button" onClick={() => setDrawerOpen(false)} className="btn btn-primary w-full">
              {pluralize(filtered.length, "Produkt", "Produkte")} ansehen
              <ArrowRightIcon className="btn-arrow h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CategoryChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`inline-flex min-h-11 items-center border px-3 text-[12px] font-semibold uppercase tracking-[0.05em] transition-colors sm:px-5 sm:text-[13px] sm:tracking-[0.08em] ${
          active ? "border-accent bg-accent text-[#111216]" : "border-line text-ink hover:border-accent"
        }`}
      >
        {children}
      </Link>
    </li>
  );
}

function FilterPanel({
  filters,
  brands,
  hasPromos,
  activeCount,
  onChange,
  onReset,
}: {
  filters: CatalogFilters;
  brands: [string, number][];
  hasPromos: boolean;
  activeCount: number;
  onChange: (patch: Partial<CatalogFilters>) => void;
  onReset: () => void;
}) {
  const currency = useCurrency();
  return (
    <div className="space-y-9">
      <div className="flex items-center justify-between">
        <h2 className="eyebrow">Verfeinern</h2>
        {activeCount > 0 && (
          <button type="button" onClick={onReset} className="-my-2 py-2 text-xs font-semibold underline underline-offset-4">
            Alles löschen
          </button>
        )}
      </div>

      <div>
        <label htmlFor="catalog-search" className="field-label">
          Suche
        </label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="catalog-search"
            type="search"
            value={filters.q}
            onChange={(e) => onChange({ q: e.target.value })}
            placeholder="Produkt, Marke…"
            className="field pl-10 text-sm"
          />
        </div>
      </div>

      {brands.length > 0 && (
        <fieldset>
          <legend className="field-label">Marke</legend>
          <div className="mt-1 space-y-1">
            {brands.map(([brand, count]) => {
              const checked = filters.brands.includes(brand);
              return (
                <label key={brand} className="flex cursor-pointer items-center justify-between gap-3 py-1.5 text-sm">
                  <span className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onChange({
                          brands: checked ? filters.brands.filter((b) => b !== brand) : [...filters.brands, brand],
                        })
                      }
                      className="h-[18px] w-[18px] accent-ink"
                    />
                    {brand}
                  </span>
                  <span className="text-xs text-muted">{count}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="field-label">Preis ({currency})</legend>
        <div className="mt-1 grid grid-cols-2 gap-3">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={filters.min}
            onChange={(e) => onChange({ min: e.target.value.replace(/\D/g, "") })}
            placeholder="Min"
            aria-label={`Mindestpreis in ${currency}`}
            className="field text-sm"
          />
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={filters.max}
            onChange={(e) => onChange({ max: e.target.value.replace(/\D/g, "") })}
            placeholder="Max"
            aria-label={`Höchstpreis in ${currency}`}
            className="field text-sm"
          />
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="field-label">Verfügbarkeit</legend>
        <label className="flex cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={filters.available}
            onChange={(e) => onChange({ available: e.target.checked })}
            className="h-[18px] w-[18px] accent-ink"
          />
          Sofort verfügbar
        </label>
        {hasPromos && (
          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={filters.promo}
              onChange={(e) => onChange({ promo: e.target.checked })}
              className="h-[18px] w-[18px] accent-ink"
            />
            Im Angebot
          </label>
        )}
      </fieldset>
    </div>
  );
}

function EmptyState({ title, text, action }: { title: string; text: string; action: React.ReactNode }) {
  return (
    <div className="border border-line bg-cream/60 px-6 py-14 sm:px-12">
      <p className="text-xl font-semibold tracking-tight">{title}</p>
      <p className="mt-3 max-w-lg text-muted">{text}</p>
      <div className="mt-8">{action}</div>
    </div>
  );
}

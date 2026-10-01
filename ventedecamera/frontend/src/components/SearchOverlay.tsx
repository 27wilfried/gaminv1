"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { searchProducts } from "@/lib/api";
import { useFormatPrice } from "@/lib/currency";
import type { Product } from "@/lib/types";
import { ArrowRightIcon, CameraIcon, CloseIcon, SearchIcon } from "./Icons";

const MIN_QUERY = 2;
const MAX_RESULTS = 6;

type Status = "idle" | "loading" | "done" | "error";

export default function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const formatPrice = useFormatPrice();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controller = useRef<AbortController | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Focus after the panel transition has started.
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  function runSearch(value: string) {
    if (timer.current) clearTimeout(timer.current);
    controller.current?.abort();
    const q = value.trim();
    if (q.length < MIN_QUERY) {
      setStatus("idle");
      setResults([]);
      return;
    }
    setStatus("loading");
    timer.current = setTimeout(async () => {
      const ctrl = new AbortController();
      controller.current = ctrl;
      try {
        const found = await searchProducts(q, ctrl.signal);
        setResults(found.slice(0, MAX_RESULTS));
        setTotal(found.length);
        setStatus("done");
      } catch (err) {
        if ((err as Error).name !== "AbortError") setStatus("error");
      }
    }, 250);
  }

  function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    const q = query.trim();
    onClose();
    router.push(q ? `/boutique?q=${encodeURIComponent(q)}` : "/boutique");
  }

  return (
    <div
      className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
      inert={!open}
    >
      <div
        className={`absolute inset-0 bg-ink/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Recherche"
        className={`absolute inset-x-0 top-0 max-h-[100svh] overflow-y-auto bg-white transition-all duration-[400ms] ease-premium ${
          open ? "translate-y-0 opacity-100" : "-translate-y-6 opacity-0"
        }`}
      >
        <div className="shell py-5 lg:py-10">
          <form onSubmit={submit} role="search" className="flex items-center gap-3 border-b-2 border-ink pb-3">
            <SearchIcon className="h-6 w-6 lg:h-7 lg:w-7" />
            <label htmlFor="recherche-globale" className="sr-only">
              Rechercher un produit
            </label>
            <input
              ref={inputRef}
              id="recherche-globale"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                runSearch(e.target.value);
              }}
              placeholder="Appareil, objectif, marque…"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-2 text-xl font-medium tracking-tight outline-none placeholder:text-[#a5a5a5] focus-visible:outline-none lg:text-3xl"
            />
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 w-11 items-center justify-center"
              aria-label="Fermer la recherche"
            >
              <CloseIcon className="h-6 w-6" />
            </button>
          </form>

          <div className="min-h-24 pt-6" aria-live="polite">
            {status === "idle" && (
              <p className="text-sm text-muted">
                Saisissez au moins {MIN_QUERY} caractères, puis appuyez sur Entrée pour voir tous les résultats.
              </p>
            )}
            {status === "loading" && <p className="text-sm text-muted">Recherche en cours…</p>}
            {status === "error" && (
              <p className="text-sm text-muted">
                La recherche rapide est indisponible. Appuyez sur Entrée pour chercher dans la boutique.
              </p>
            )}
            {status === "done" && results.length === 0 && (
              <p className="text-sm text-muted">Aucun produit ne correspond à « {query.trim()} ».</p>
            )}
            {status === "done" && results.length > 0 && (
              <>
                <ul className="grid gap-x-8 gap-y-4 md:grid-cols-2 xl:grid-cols-3">
                  {results.map((product) => (
                    <li key={product.slug}>
                      <Link
                        href={`/produit/${product.slug}`}
                        onClick={onClose}
                        className="group flex items-center gap-4"
                      >
                        <span className="relative h-20 w-16 shrink-0 overflow-hidden bg-cream">
                          {product.image ? (
                            <Image src={product.image} alt="" fill sizes="64px" className="object-cover" />
                          ) : (
                            <span className="flex h-full items-center justify-center text-[#c9c3b7]">
                              <CameraIcon className="h-6 w-6" strokeWidth={1} />
                            </span>
                          )}
                        </span>
                        <span className="min-w-0">
                          {product.brand && (
                            <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                              {product.brand}
                            </span>
                          )}
                          <span className="block truncate font-medium group-hover:underline">{product.name}</span>
                          <span className="mt-0.5 block text-sm">{formatPrice(product.price)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={submit} className="btn btn-outline mt-8">
                  Voir {total > MAX_RESULTS ? `les ${total} résultats` : "dans la boutique"}
                  <ArrowRightIcon className="btn-arrow h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useCart } from "@/lib/cart";
import { brandHref, cameraBrands, cameraCategorySlug, infoLinks } from "@/lib/site";
import type { Category } from "@/lib/types";
import { ArrowRightIcon, BagIcon, CloseIcon } from "./Icons";
import Logo from "./Logo";

export default function MobileMenu({
  open,
  onClose,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  categories: Category[];
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const { itemCount, hydrated } = useCart();

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <div
      id="menu-mobile"
      className={`fixed inset-0 z-[60] lg:hidden ${open ? "" : "pointer-events-none"}`}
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
        aria-label="Menu"
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white transition-transform duration-[400ms] ease-premium ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Logo onClick={onClose} />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center"
            aria-label="Fermer le menu"
          >
            <CloseIcon className="h-6 w-6" />
          </button>
        </div>

        <nav aria-label="Navigation mobile" className="flex-1 overflow-y-auto px-4 pb-8 pt-6">
          <Link
            href="/boutique"
            onClick={onClose}
            className="flex items-center justify-between border-b border-line py-4 text-2xl font-semibold tracking-tight"
          >
            Boutique
            <ArrowRightIcon className="h-5 w-5" />
          </Link>

          {categories.length > 0 && (
            <div className="border-b border-line py-5">
              <p className="eyebrow text-muted">Catégories</p>
              <ul className="mt-3 space-y-1">
                {categories.map((category) => (
                  <li key={category.slug}>
                    <Link
                      href={`/categorie/${category.slug}`}
                      onClick={onClose}
                      className="flex items-center justify-between py-2 text-lg font-medium"
                    >
                      {category.name}
                      {category.productCount > 0 && (
                        <span className="text-sm text-muted">{category.productCount}</span>
                      )}
                    </Link>
                    {category.slug === cameraCategorySlug && (
                      <ul aria-label="Marques" className="mb-2 flex flex-wrap gap-2 pl-3">
                        {cameraBrands.map((brand) => (
                          <li key={brand}>
                            <Link
                              href={brandHref(brand)}
                              onClick={onClose}
                              className="inline-flex min-h-11 items-center border border-line px-4 text-sm font-medium"
                            >
                              {brand}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ul className="py-5">
            {infoLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={onClose} className="block py-2 text-lg font-medium">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-line p-4">
          <Link href="/panier" onClick={onClose} className="btn btn-primary w-full">
            <BagIcon className="h-5 w-5" />
            Voir le panier{hydrated && itemCount > 0 ? ` (${itemCount})` : ""}
          </Link>
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useCart } from "@/lib/cart";
import { infoLinks } from "@/lib/site";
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

  // Liens qui entrent en cascade (décalage croissant) quand le panneau s'ouvre.
  const itemStyle = (index: number) =>
    open ? { transitionDelay: `${110 + index * 40}ms` } : { transitionDelay: "0ms" };
  let itemIndex = 0;

  return (
    <div
      id="menu-mobile"
      className={`fixed inset-0 z-[60] lg:hidden ${open ? "menu-open" : "pointer-events-none"}`}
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
        aria-label="Menü"
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-[#15161a] transition-transform duration-[400ms] ease-premium ${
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
            aria-label="Menü schliessen"
          >
            <CloseIcon className="h-6 w-6" />
          </button>
        </div>

        <nav aria-label="Mobile Navigation" className="flex-1 overflow-y-auto px-4 pb-8 pt-6">
          <Link
            href="/boutique"
            onClick={onClose}
            style={itemStyle(itemIndex++)}
            className="menu-item flex items-center justify-between border-b border-line py-4 text-2xl font-semibold tracking-tight"
          >
            Katalog
            <ArrowRightIcon className="h-5 w-5" />
          </Link>

          {categories.length > 0 && (
            <div className="menu-item border-b border-line py-5" style={itemStyle(itemIndex++)}>
              <p className="eyebrow text-muted">Kategorien</p>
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
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ul className="py-5">
            {infoLinks.map((link) => (
              <li key={link.href} className="menu-item" style={itemStyle(itemIndex++)}>
                <Link href={link.href} onClick={onClose} className="block py-2 text-lg font-medium">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="menu-item border-t border-line p-4" style={itemStyle(itemIndex++)}>
          <Link href="/panier" onClick={onClose} className="btn btn-primary w-full">
            <BagIcon className="h-5 w-5" />
            Warenkorb ansehen{hydrated && itemCount > 0 ? ` (${itemCount})` : ""}
          </Link>
        </div>
      </div>
    </div>
  );
}

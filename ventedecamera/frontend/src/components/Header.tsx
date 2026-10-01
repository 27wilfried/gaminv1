"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { categoryImages, defaultCategoryImage } from "@/lib/content";
import { pluralize } from "@/lib/format";
import { brandHref, cameraBrands, cameraCategorySlug } from "@/lib/site";
import type { Category } from "@/lib/types";
import { ArrowRightIcon, BagIcon, ChevronDownIcon, MenuIcon, SearchIcon } from "./Icons";
import Logo from "./Logo";
import MobileMenu from "./MobileMenu";
import SearchOverlay from "./SearchOverlay";

export default function Header({ categories }: { categories: Category[] }) {
  const pathname = usePathname();
  const { itemCount, hydrated } = useCart();
  const [megaOpen, setMegaOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function openMega() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMegaOpen(true);
  }
  function scheduleCloseMega() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMegaOpen(false), 160);
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const categoriesActive = pathname.startsWith("/categorie/");
  const cartLabel = hydrated && itemCount > 0 ? `Panier, ${pluralize(itemCount, "article")}` : "Panier";
  // Few categories (the shop has two): wider, shorter cards.
  const fewCategories = categories.length <= 3;
  const menuColumns = ["", "grid-cols-1", "grid-cols-2", "grid-cols-3"][categories.length] ?? "grid-cols-3 xl:grid-cols-5";

  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-accent focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-ink"
      >
        Aller au contenu
      </a>

      <header
        className="sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur-md supports-backdrop-filter:bg-white/85"
        onKeyDown={(e) => {
          if (e.key === "Escape") setMegaOpen(false);
        }}
      >
        <div className="shell flex h-16 items-center justify-between gap-3 lg:h-20 lg:gap-6">
          <Logo onClick={() => setMegaOpen(false)} />

          <nav aria-label="Navigation principale" className="hidden items-center gap-10 lg:flex">
            <HeaderLink href="/boutique" active={isActive("/boutique")}>
              Boutique
            </HeaderLink>

            <div onMouseEnter={openMega} onMouseLeave={scheduleCloseMega}>
              <button
                type="button"
                className={`nav-link inline-flex h-20 items-center gap-1.5 transition-colors hover:text-ink ${
                  megaOpen || categoriesActive ? "text-ink" : "text-ink/70"
                }`}
                aria-expanded={megaOpen}
                aria-controls="menu-categories"
                onClick={() => setMegaOpen((v) => !v)}
              >
                Catégories
                <ChevronDownIcon
                  className={`h-4 w-4 transition-transform duration-300 ${megaOpen ? "rotate-180" : ""}`}
                />
              </button>

              <div
                id="menu-categories"
                hidden={!megaOpen}
                className="absolute inset-x-0 top-full border-b border-line bg-white shadow-[0_24px_48px_-24px_rgba(17,17,17,0.18)]"
              >
                <div className="shell grid grid-cols-[1fr_280px] gap-10 py-10">
                  {categories.length > 0 ? (
                    <ul className={`grid gap-6 ${menuColumns}`}>
                      {categories.map((category) => {
                        const fallback = categoryImages[category.slug] ?? defaultCategoryImage;
                        return (
                          <li key={category.slug}>
                            <Link
                              href={`/categorie/${category.slug}`}
                              onClick={() => setMegaOpen(false)}
                              className="group block"
                            >
                              <div
                                className={`relative overflow-hidden bg-cream ${fewCategories ? "aspect-[16/7]" : "aspect-[4/3]"}`}
                              >
                                <Image
                                  src={category.image ?? fallback.src}
                                  alt=""
                                  fill
                                  sizes={fewCategories ? "480px" : "220px"}
                                  className="object-cover transition-transform duration-500 ease-premium group-hover:scale-[1.05]"
                                />
                              </div>
                              <p className="mt-3 text-sm font-semibold">{category.name}</p>
                              <p className="mt-0.5 text-xs text-muted">
                                {category.productCount > 0
                                  ? pluralize(category.productCount, "produit")
                                  : "Sélection en préparation"}
                              </p>
                            </Link>
                            {category.slug === cameraCategorySlug && (
                              <ul aria-label="Marques" className="mt-3 flex flex-wrap gap-2">
                                {cameraBrands.map((brand) => (
                                  <li key={brand}>
                                    <Link
                                      href={brandHref(brand)}
                                      onClick={() => setMegaOpen(false)}
                                      className="inline-flex border border-line px-3 py-1.5 text-xs font-semibold transition-colors hover:border-ink hover:bg-ink hover:text-white"
                                    >
                                      {brand}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted">Les catégories sont momentanément indisponibles.</p>
                  )}
                  <div className="flex flex-col justify-between border-l border-line pl-10">
                    <div>
                      <p className="eyebrow text-muted">Choisir son équipement</p>
                      <p className="mt-3 text-xl font-semibold leading-snug tracking-tight">
                        Tout commence par le bon outil.
                      </p>
                    </div>
                    <Link
                      href="/boutique"
                      onClick={() => setMegaOpen(false)}
                      className="btn btn-primary mt-6 self-start"
                    >
                      Toute la boutique
                      <ArrowRightIcon className="btn-arrow h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <HeaderLink href="/a-propos" active={isActive("/a-propos")}>
              À propos
            </HeaderLink>
            <HeaderLink href="/contact" active={isActive("/contact")}>
              Contact
            </HeaderLink>
          </nav>

          <div className="flex items-center sm:gap-1 lg:gap-6">
            <button
              type="button"
              onClick={() => {
                setMegaOpen(false);
                setSearchOpen(true);
              }}
              className="nav-link inline-flex h-11 min-w-10 items-center justify-center gap-2 text-ink/70 sm:min-w-11 transition-colors hover:text-ink"
              aria-label="Rechercher un produit"
            >
              <SearchIcon className="h-[22px] w-[22px] lg:h-5 lg:w-5" />
              <span className="hidden lg:inline">Recherche</span>
            </button>

            <Link
              href="/panier"
              onClick={() => setMegaOpen(false)}
              className={`nav-link relative inline-flex h-11 min-w-10 items-center justify-center gap-2 transition-colors sm:min-w-11 hover:text-ink ${
                isActive("/panier") ? "text-ink" : "text-ink/70"
              }`}
              aria-label={cartLabel}
            >
              <BagIcon className="h-[22px] w-[22px] lg:h-5 lg:w-5" />
              <span className="hidden lg:inline">Panier</span>
              {hydrated && itemCount > 0 && (
                <span className="absolute right-0 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-ink lg:static lg:h-5 lg:min-w-5 lg:text-[11px]">
                  {itemCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex h-11 w-10 items-center justify-center text-ink sm:w-11 lg:hidden"
              aria-label="Ouvrir le menu"
              aria-expanded={menuOpen}
              aria-controls="menu-mobile"
            >
              <MenuIcon className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} categories={categories} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

function HeaderLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`nav-link relative inline-flex h-20 items-center transition-colors hover:text-ink ${
        active ? "text-ink" : "text-ink/70"
      }`}
    >
      {children}
      {active && <span className="absolute inset-x-0 bottom-0 h-[3px] bg-accent" aria-hidden="true" />}
    </Link>
  );
}

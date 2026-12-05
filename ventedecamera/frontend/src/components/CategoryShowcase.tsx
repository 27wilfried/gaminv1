import Image from "next/image";
import Link from "next/link";
import { categoryImages, defaultCategoryImage } from "@/lib/content";
import { pluralize } from "@/lib/format";
import type { Category } from "@/lib/types";
import { ArrowRightIcon } from "./Icons";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

export function categoryPicture(category: Category) {
  const fallback = categoryImages[category.slug] ?? defaultCategoryImage;
  return { src: category.image ?? fallback.src, alt: category.image ? category.name : fallback.alt };
}

export default function CategoryShowcase({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  // Editorial layout (one large card + a 2×2 block) when there are exactly 5
  // categories; a regular grid otherwise.
  const bento = categories.length === 5;
  const columns = Math.min(categories.length, 4);

  return (
    <section aria-labelledby="titre-categories" className="shell py-20 lg:py-32">
      <Reveal>
        <SectionHeading
          id="titre-categories"
          eyebrow="Wähle deine Ausrüstung"
          title={
            <>
              Alles beginnt
              <br />
              mit dem richtigen Equipment.
            </>
          }
          text="PlayStation-, Xbox- und Nintendo-Konsolen: Wähle dein Gaming-Universum."
          link={{ href: "/boutique", label: "Ganzer Shop" }}
        />
      </Reveal>

      <ul
        className={`mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:mt-16 ${
          bento
            ? "lg:grid-cols-4 lg:grid-rows-[repeat(2,minmax(0,340px))]"
            : columns === 4
              ? "lg:grid-cols-4"
              : columns === 3
                ? "lg:grid-cols-3"
                : "lg:grid-cols-2"
        }`}
      >
        {categories.map((category, i) => {
          const big = bento && i === 0;
          const picture = categoryPicture(category);
          return (
            <Reveal
              as="li"
              key={category.slug}
              delay={i * 80}
              className={big ? "col-span-2 lg:row-span-2" : bento ? "" : "col-span-1"}
            >
              <Link
                href={`/categorie/${category.slug}`}
                className={`group relative block h-full overflow-hidden bg-ink ${
                  big
                    ? "aspect-[4/3] lg:aspect-auto"
                    : bento
                      ? "aspect-square lg:aspect-auto"
                      : columns <= 2
                        ? "aspect-[4/5] sm:aspect-[4/3]"
                        : "aspect-[4/5]"
                }`}
              >
                <Image
                  src={picture.src}
                  alt={picture.alt}
                  fill
                  sizes={big ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
                  className="object-cover opacity-90 transition-transform duration-[900ms] ease-premium group-hover:scale-[1.05]"
                />
                <div
                  className="absolute inset-0 bg-[linear-gradient(0deg,rgba(8,8,8,0.78)_0%,rgba(8,8,8,0.1)_55%,rgba(8,8,8,0)_100%)]"
                  aria-hidden="true"
                />
                <span className="absolute left-4 top-4 text-xs font-semibold tabular-nums tracking-[0.14em] text-white/70 lg:left-6 lg:top-6">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="on-dark absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 lg:p-6">
                  <div>
                    <h3 className={`font-semibold tracking-tight ${big ? "text-2xl lg:text-4xl" : "text-lg lg:text-2xl"}`}>
                      {category.name}
                    </h3>
                    <p className="mt-1 text-xs text-white/70 sm:text-sm">
                      {category.productCount > 0
                        ? pluralize(category.productCount, "Produkt", "Produkte")
                        : "Auswahl in Vorbereitung"}
                    </p>
                  </div>
                  <span className="hidden h-11 w-11 shrink-0 items-center justify-center bg-accent text-ink transition-transform duration-300 ease-premium group-hover:translate-x-1 sm:inline-flex">
                    <ArrowRightIcon className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
}

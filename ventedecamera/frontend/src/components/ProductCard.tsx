import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { discountPercent, stockLabels } from "@/lib/format";
import { ArrowRightIcon, CameraIcon } from "./Icons";
import Price from "./Price";
import { dotClass } from "./StockStatus";

export default function ProductCard({
  product,
  priority = false,
}: {
  product: Product;
  /** Load the image eagerly (first row above the fold). */
  priority?: boolean;
}) {
  const soldOut = product.stock === "out_of_stock";
  const hasVariants = product.hasOptions || (product.variants?.length ?? 0) > 1;
  const discount = discountPercent(product.price, product.compareAtPrice);

  return (
    <article className="group relative h-full">
      <Link href={`/produit/${product.slug}`} className="flex h-full flex-col focus-visible:outline-offset-4">
        {/* Packshots on white: shown whole (contain), never cropped. */}
        <div className="relative aspect-square overflow-hidden border border-line bg-white transition-colors duration-300 group-hover:border-[#cfcbc2]">
          {product.image ? (
            <Image
              src={product.image}
              alt={[product.brand, product.name].filter(Boolean).join(" ")}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
              className={`object-contain p-[9%] transition-transform duration-[650ms] ease-premium group-hover:scale-[1.05] ${
                soldOut ? "opacity-50" : ""
              }`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-cream text-[#c9c3b7]">
              <CameraIcon className="h-10 w-10 sm:h-12 sm:w-12" strokeWidth={1} />
            </div>
          )}

          <div className="absolute left-2 top-2 flex flex-col items-start gap-1 sm:left-3 sm:top-3 sm:gap-1.5">
            {discount && <span className="badge badge-accent max-sm:px-2">−{discount} %</span>}
            {product.badge && <span className="badge badge-dark max-sm:px-2">{product.badge}</span>}
            {soldOut && (
              <span className="badge bg-cream text-ink max-sm:px-2">{stockLabels.out_of_stock}</span>
            )}
          </div>

          {/* Action revealed on hover / keyboard focus (the whole card stays clickable on touch). */}
          <div className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-between bg-ink px-4 py-3.5 text-white transition-transform duration-[350ms] ease-premium group-hover:translate-y-0 group-focus-within:translate-y-0 max-md:hidden">
            <span className="text-[12px] font-semibold uppercase tracking-[0.12em]">Voir le produit</span>
            <ArrowRightIcon className="h-4 w-4 text-accent" />
          </div>
        </div>

        <div className="flex flex-1 flex-col pt-3 sm:pt-4">
          {product.brand && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted sm:tracking-[0.14em]">
              {product.brand}
            </p>
          )}
          {/* Two lines reserved so prices line up across a row. */}
          <h3 className="mt-1 line-clamp-2 min-h-[2.75em] text-[13px] font-medium leading-snug sm:text-[15px]">
            {product.name}
          </h3>
          <div className="mt-auto pt-2.5">
            <Price
              price={product.price}
              compareAt={product.compareAtPrice}
              unit={product.unit || undefined}
              fromPrice={hasVariants}
              showDiscountBadge={false}
              size="md"
            />
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted sm:text-xs">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass[product.stock] ?? dotClass.in_stock}`} aria-hidden="true" />
              {stockLabels[product.stock] ?? stockLabels.in_stock}
            </p>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function ProductGrid({
  products,
  columns = 4,
  priorityCount = 0,
}: {
  products: Product[];
  columns?: 3 | 4;
  /** Number of leading cards whose image loads eagerly. */
  priorityCount?: number;
}) {
  return (
    <div
      className={`grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-6 sm:gap-y-12 md:grid-cols-3 ${
        columns === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
      }`}
    >
      {products.map((product, i) => (
        <ProductCard key={product.slug} product={product} priority={i < priorityCount} />
      ))}
    </div>
  );
}

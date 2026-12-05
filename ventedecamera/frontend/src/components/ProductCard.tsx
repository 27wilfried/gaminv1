import GamingProductCard from "./GamingProductCard";
import type { Product } from "@/lib/types";

export default function ProductCard({product, priority = false}: {product: Product; priority?: boolean}) {
  return <GamingProductCard product={product} priority={priority} />;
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
      className={`grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 ${
        columns === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
      }`}
    >
      {products.map((product, i) => (
        <ProductCard key={product.slug} product={product} priority={i < priorityCount} />
      ))}
    </div>
  );
}

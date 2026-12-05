"use client";

import { useFormatPrice } from "@/lib/currency";
import { discountPercent } from "@/lib/format";

export default function Price({
  price,
  compareAt = null,
  unit,
  fromPrice = false,
  size = "md",
  showDiscountBadge = true,
  className = "",
}: {
  price: number;
  compareAt?: number | null;
  unit?: string;
  /** Prefix « Dès » when the product has several variants at different prices. */
  fromPrice?: boolean;
  size?: "sm" | "md" | "lg";
  /** The product card shows the « −x % » badge on its photo instead. */
  showDiscountBadge?: boolean;
  className?: string;
}) {
  const formatPrice = useFormatPrice();
  const discount = discountPercent(price, compareAt);
  const priceClass =
    size === "lg" ? "text-[28px] font-semibold tracking-tight" : size === "md" ? "text-[15px] font-semibold" : "text-sm font-semibold";

  return (
    <p className={`flex flex-wrap items-baseline gap-x-2.5 gap-y-1 ${className}`}>
      {fromPrice && <span className="text-xs font-medium uppercase tracking-wider text-muted">Ab</span>}
      <span className={priceClass}>
        <span className="sr-only">{discount ? "Aktionspreis: " : "Preis: "}</span>
        {formatPrice(price)}
      </span>
      {unit && <span className="text-xs text-muted">/ {unit}</span>}
      {discount && compareAt && (
        <>
          <span className="text-sm text-muted line-through decoration-1">
            <span className="sr-only">Normaler Preis: </span>
            {formatPrice(compareAt)}
          </span>
          {showDiscountBadge && <span className="badge badge-accent">−{discount} %</span>}
        </>
      )}
    </p>
  );
}

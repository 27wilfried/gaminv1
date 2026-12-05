import { stockLabels } from "@/lib/format";
import type { StockCode } from "@/lib/types";

export const dotClass: Record<StockCode, string> = {
  in_stock: "bg-[#3aa55d]",
  low_stock: "bg-[#e0a100]",
  preorder: "bg-muted",
  out_of_stock: "bg-danger",
};

export default function StockStatus({
  stock,
  className = "",
}: {
  stock: StockCode;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium ${className}`}>
      <span className={`h-2 w-2 rounded-full ${dotClass[stock] ?? dotClass.in_stock}`} aria-hidden="true" />
      {stockLabels[stock] ?? stockLabels.in_stock}
    </span>
  );
}

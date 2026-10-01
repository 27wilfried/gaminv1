"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/lib/cart";
import { useFormatPrice } from "@/lib/currency";
import { isPurchasable } from "@/lib/format";
import type { Product, StockCode } from "@/lib/types";
import { ArrowRightIcon, BagIcon, CheckIcon, MinusIcon, PlusIcon } from "./Icons";
import Price from "./Price";
import StockStatus from "./StockStatus";

const MAX_QUANTITY = 99;

type Props = {
  product: Product;
  /** Called with the photo of the selected option (or undefined). */
  onImageChange?: (image: string | undefined) => void;
};

export default function ProductBuyBox({ product, onImageChange }: Props) {
  const formatPrice = useFormatPrice();
  const options = useMemo(() => product.options ?? [], [product.options]);
  const hasOptions = options.length > 0;
  const variants = product.variants ?? [];
  const hasVariants = !hasOptions && variants.length > 0;

  const finishes = useMemo(() => Array.from(new Set(options.map((o) => o.finish))), [options]);
  const configurations = useMemo(() => Array.from(new Set(options.map((o) => o.configuration))), [options]);

  const [finish, setFinish] = useState(finishes[0] ?? "");
  const [configuration, setConfiguration] = useState(
    options.find((o) => o.finish === finishes[0])?.configuration ?? configurations[0] ?? ""
  );
  const [variantIndex, setVariantIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const { addItem } = useCart();

  const selectedOption = hasOptions
    ? (options.find((o) => o.finish === finish && o.configuration === configuration) ?? options[0])
    : undefined;
  const variant = hasVariants ? variants[Math.min(variantIndex, variants.length - 1)] : undefined;

  const unitPrice = selectedOption?.price ?? variant?.price ?? product.price;
  const unit = selectedOption?.unit ?? variant?.unit ?? product.unit;
  const stock: StockCode = selectedOption?.stock ?? product.stock;
  const label = selectedOption
    ? `${selectedOption.finish} — ${selectedOption.configuration}`
    : (variant?.label ?? product.format ?? "");
  const purchasable = isPurchasable(stock);
  // The "compare at" price belongs to the base product price only.
  const compareAt = unitPrice === product.price ? product.compareAtPrice : null;

  function chooseFinish(value: string) {
    setFinish(value);
    setAdded(false);
    let next = options.find((o) => o.finish === value && o.configuration === configuration);
    if (!next) {
      next = options.find((o) => o.finish === value);
      if (next) setConfiguration(next.configuration);
    }
    onImageChange?.(next?.image);
  }

  function chooseConfiguration(value: string) {
    setConfiguration(value);
    setAdded(false);
    onImageChange?.(options.find((o) => o.finish === finish && o.configuration === value)?.image);
  }

  function handleAdd() {
    if (!purchasable) return;
    addItem(
      {
        slug: product.slug,
        name: product.name,
        brand: product.brand || undefined,
        variantLabel: label,
        unitPrice,
        image: selectedOption?.image ?? (product.image || undefined),
      },
      quantity
    );
    setAdded(true);
  }

  const addLabel = !purchasable ? "Épuisé" : added ? "Ajouté au panier" : "Ajouter au panier";

  return (
    <>
      <Price price={unitPrice} compareAt={compareAt} unit={unit || undefined} size="lg" />

      <div className="mt-8 space-y-7">
        {hasOptions && (
          <>
            <OptionGroup label="Finition" value={finish}>
              {finishes.map((f) => {
                const available = options.some((o) => o.finish === f && isPurchasable(o.stock));
                return (
                  <OptionButton key={f} selected={f === finish} disabled={!available} onClick={() => chooseFinish(f)}>
                    {f}
                  </OptionButton>
                );
              })}
            </OptionGroup>
            <OptionGroup label="Configuration" value={configuration}>
              {configurations.map((c) => {
                const option = options.find((o) => o.finish === finish && o.configuration === c);
                return (
                  <OptionButton
                    key={c}
                    selected={c === configuration}
                    disabled={!option || !isPurchasable(option.stock)}
                    onClick={() => chooseConfiguration(c)}
                  >
                    {c}
                  </OptionButton>
                );
              })}
            </OptionGroup>
          </>
        )}

        {hasVariants && variants.length > 1 && (
          <OptionGroup label="Version" value={variant?.label ?? ""}>
            {variants.map((v, i) => (
              <OptionButton
                key={v.label}
                selected={i === variantIndex}
                onClick={() => {
                  setVariantIndex(i);
                  setAdded(false);
                }}
              >
                <span className="block">{v.label}</span>
                <span className="mt-0.5 block text-xs font-normal opacity-70">{formatPrice(v.price)}</span>
              </OptionButton>
            ))}
          </OptionGroup>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-4">
          <StockStatus stock={stock} />
          {product.deliveryEstimate && purchasable && (
            <span className="text-sm text-muted">{product.deliveryEstimate}</span>
          )}
        </div>

        {/* Very narrow phones: the button drops below the quantity, full width. */}
        <div className="flex flex-wrap gap-3">
          <div className="flex h-[52px] items-center border border-line" role="group" aria-label="Quantité">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              className="inline-flex h-full w-11 items-center justify-center transition-opacity disabled:opacity-30"
              aria-label="Diminuer la quantité"
            >
              <MinusIcon className="h-4 w-4" />
            </button>
            <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
              disabled={quantity >= MAX_QUANTITY}
              className="inline-flex h-full w-11 items-center justify-center transition-opacity disabled:opacity-30"
              aria-label="Augmenter la quantité"
            >
              <PlusIcon className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={!purchasable}
            className="btn btn-primary min-h-[52px] min-w-[180px] flex-1 max-sm:gap-2 max-sm:px-4 max-sm:tracking-[0.04em]"
          >
            {added ? (
              <CheckIcon className="h-4 w-4 max-[379px]:hidden" />
            ) : (
              <BagIcon className="h-4 w-4 max-[379px]:hidden" />
            )}
            {addLabel}
          </button>
        </div>

        {added && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-cream px-4 py-3.5" role="status">
            <p className="text-sm">
              <strong className="font-semibold">{quantity > 1 ? `${quantity} articles ajoutés` : "Article ajouté"}</strong>{" "}
              · {formatPrice(unitPrice * quantity)}
            </p>
            <Link href="/panier" className="nav-link inline-flex items-center gap-2 text-[13px] font-semibold">
              <span className="link-underline">Voir le panier</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Sticky purchase bar on mobile. */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs text-muted">{label || product.name}</p>
          <p className="text-base font-semibold">{formatPrice(unitPrice * quantity)}</p>
        </div>
        <button type="button" onClick={handleAdd} disabled={!purchasable} className="btn btn-primary shrink-0 px-5">
          {added ? <CheckIcon className="h-4 w-4" /> : <BagIcon className="h-4 w-4" />}
          {!purchasable ? "Épuisé" : added ? "Ajouté" : "Ajouter"}
        </button>
      </div>
    </>
  );
}

function OptionGroup({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="field-label">
        {label} {value && <span className="ml-1 font-normal normal-case tracking-normal text-muted">— {value}</span>}
      </legend>
      <div className="mt-1 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function OptionButton({
  selected,
  disabled = false,
  onClick,
  children,
}: {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`min-h-11 border px-4 py-2.5 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:text-muted disabled:line-through disabled:opacity-50 ${
        selected ? "border-ink bg-ink text-white" : "border-line hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}

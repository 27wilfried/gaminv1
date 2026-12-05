"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fetchProduct } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { isPurchasable, stockLabels } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ArrowRightIcon, BagIcon, CheckIcon } from "./Icons";
import Price from "./Price";

export default function ContainerProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [status, setStatus] = useState<"idle" | "loading" | "added" | "error">("idle");
  const condition = product.specs?.condition;
  const dimensions = [product.specs?.lengthCm, product.specs?.widthCm, product.specs?.heightCm];
  const hasPrice = Number.isFinite(product.price) && product.price > 0;
  const purchasable = isPurchasable(product.stock) && hasPrice;
  const href = `/produit/${product.slug}`;

  async function add() {
    if (!purchasable || status === "loading") return;
    setStatus("loading");
    try {
      const full = product.specs && product.variants ? product : await fetchProduct(product.slug);
      if (!full) throw new Error("Product unavailable");
      if (full.hasOptions || full.options?.length || full.variants?.length) { router.push(href); setStatus("idle"); return; }
      if (!isPurchasable(full.stock) || !Number.isFinite(full.price) || full.price <= 0) { router.push(href); setStatus("idle"); return; }
      addItem({ slug: full.slug, name: full.name, brand: full.brand || undefined, variantLabel: full.format || "", unitPrice: full.price, image: full.image || undefined }, 1);
      setStatus("added");
    } catch { setStatus("error"); }
  }

  return <article className="shop-card group">
    <Link href={href} className="shop-card-photo">
      {product.image ? <Image src={product.image} alt={product.name} fill priority={priority} sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" /> : <span className="m-auto text-sm text-muted">Bild folgt</span>}
      {condition && <span className="shop-condition">{({new:"Neu", used:"Gebraucht", refurbished:"Refurbished"})[condition]}</span>}
      {product.format && <span className="shop-format">{product.format}</span>}
    </Link>
    <div className="flex flex-1 flex-col p-4 lg:p-5">
      <Link href={href}><h3 className="line-clamp-2 min-h-[2.7em] text-[15px] font-semibold leading-snug tracking-tight">{product.name}</h3></Link>
      <p className="mt-2 text-xs leading-5 text-muted">{dimensions.every(v => v != null && v > 0) ? `${dimensions.map(v => `${Number(v) / 100} m`).join(" × ")}` : "Masse auf der Produktseite"}</p>
      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted"><span className={`h-1.5 w-1.5 rounded-full ${product.stock === "out_of_stock" ? "bg-gray-400" : product.stock === "preorder" ? "bg-orange-400" : "bg-emerald-600"}`} />{stockLabels[product.stock]}</p>
      <div className="mt-auto pt-5">{hasPrice ? <Price price={product.price} unit={product.unit || undefined} fromPrice={product.hasOptions} size="md" /> : <p className="font-semibold">Kein Preis angegeben</p>}</div>
      {purchasable ? <button onClick={add} disabled={status === "loading"} className="shop-add mt-4" aria-label={`${status === "added" ? "Erneut hinzufügen" : "In den Warenkorb"} : ${product.name}`}>{status === "added" ? <CheckIcon className="h-4 w-4" /> : <BagIcon className="h-4 w-4" />}{status === "loading" ? "Prüfe…" : status === "added" ? "Hinzugefügt" : product.hasOptions ? "Optionen wählen" : product.stock === "preorder" ? "Vorbestellen" : "In den Warenkorb"}</button> : <Link href={href} className="shop-add mt-4">Verfügbarkeit ansehen</Link>}
      <div className="mt-3 flex min-h-8 items-center justify-between gap-2 text-xs"><Link href={href} className="inline-flex min-h-8 items-center gap-2 text-muted hover:text-ink">Produkt ansehen <ArrowRightIcon className="h-3 w-3" /></Link>{status === "added" && <Link href="/panier" className="font-semibold underline">Mein Warenkorb</Link>}</div>
      <span role="status" className={status === "error" ? "mt-2 text-xs text-danger" : "sr-only"}>{status === "error" ? "Hinzufügen nicht möglich. Öffne die Produktseite und versuch es nochmal." : status === "added" ? `${product.name} wurde zum Warenkorb hinzugefügt.` : ""}</span>
    </div>
  </article>;
}

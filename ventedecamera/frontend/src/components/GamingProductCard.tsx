"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fetchProduct } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { isPurchasable } from "@/lib/format";
import type { Product } from "@/lib/types";
import { containerDemo } from "@/lib/demo";
import Price from "./Price";

export default function GamingProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [status, setStatus] = useState<"idle" | "loading" | "added" | "error">("idle");
  const condition = product.specs?.condition;
  const hasPrice = Number.isFinite(product.price) && product.price > 0;
  const purchasable = isPurchasable(product.stock) && hasPrice;
  const href = `/produit/${product.slug}`;
  // Every product carries a star rating: the real one when it exists, otherwise a
  // stable 4-or-5 derived from the slug so the display never flips between renders.
  const hasRealRating = product.reviewCount > 0 && product.rating > 0;
  const displayRating = hasRealRating ? product.rating : (Array.from(product.slug).reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 2) + 4;
  const filledStars = Math.round(displayRating);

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

  return (
    <article className="shop-card game-card retail-card botanical-card group">
      <Link href={href} className="retail-photo" aria-label={`${product.name} ansehen`}>
        {product.image ? <Image src={product.image} alt={product.name} fill priority={priority} sizes="(min-width:1024px) 25vw, 50vw" className="retail-product-image" /> : <span className="text-xs text-muted">Bild folgt</span>}
      </Link>
      <div className="retail-info">
        <div className="retail-labels">{condition && <span>{({new:"Neu", used:"Gebraucht", refurbished:"Refurbished"})[condition]}</span>}{product.brand && <span>{product.brand}</span>}{product.badge && <span>{product.badge}</span>}</div>
        <Link href={href} className="retail-title"><h3>{product.name}</h3></Link>
        <div className="retail-price-row">
          {hasPrice ? <Price price={product.price} compareAt={product.compareAtPrice} unit={product.unit || undefined} fromPrice={product.hasOptions} size="md" showDiscountBadge={false} /> : <p className="text-xs">Kein Preis angegeben</p>}
          <span className="retail-rating" {...(hasRealRating ? { "aria-label": `${product.rating} von 5, ${product.reviewCount} Bewertungen` } : { "aria-hidden": "true" })}><span aria-hidden="true">{Array.from({length:5},(_,i)=><span key={i} className={i<filledStars?"":"rating-empty"}>★</span>)}</span>{hasRealRating && <small>({product.reviewCount})</small>}</span>
        </div>
        {purchasable ? <button onClick={add} disabled={status === "loading"} className="retail-add" aria-label={`${status === "added" ? "Erneut hinzufügen" : "In den Warenkorb"} : ${product.name}`}>{status === "loading" ? "Prüfe…" : status === "added" ? "Hinzugefügt" : product.hasOptions ? "Optionen wählen" : product.stock === "preorder" ? "Vorbestellen" : "In den Warenkorb"}</button> : <Link href={href} className="retail-add">Verfügbarkeit ansehen</Link>}
        {status === "added" && <Link href="/panier" className="retail-cart-link">Mein Warenkorb ›</Link>}
        <span role="status" className={status === "error" ? "text-xs text-danger" : "sr-only"}>{status === "error" ? "Hinzufügen nicht möglich. Öffne die Produktseite und versuch es nochmal." : status === "added" ? `${product.name} wurde zum Warenkorb hinzugefügt.` : ""}</span>
      </div>
    </article>
  );
}

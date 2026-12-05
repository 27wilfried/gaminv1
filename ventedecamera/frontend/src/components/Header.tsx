"use client";
import Link from "next/link";
import { useState } from "react";
import { useCurrency } from "@/lib/currency";
import { useCart } from "@/lib/cart";
import { containerDemo } from "@/lib/demo";
import type { Category } from "@/lib/types";
import { BagIcon, MenuIcon, SearchIcon } from "./Icons";
import Logo from "./Logo";
import MobileMenu from "./MobileMenu";
import SearchOverlay from "./SearchOverlay";
export default function Header({categories}:{categories:Category[]}) {
 const currency=useCurrency();
 const {itemCount,hydrated}=useCart(); const [menu,setMenu]=useState(false); const [search,setSearch]=useState(false);
 return <><a href="#contenu" className="sr-only focus:not-sr-only">Zum Inhalt springen</a><header className="reference-header">
 <div className="reference-top">{containerDemo ? "DEMO · Produkte, Preise und Lagerbestände sind fiktiv · Bilder zur Illustration · Bestellungen deaktiviert" : "PLAYER ONE · DEIN NEUES GAMING-UNIVERSUM"}</div>
 <div className="shell reference-mainnav"><Logo tone="light"/><nav aria-label="Hauptnavigation"><Link href="/">Start</Link><Link href="/boutique">Shop</Link><Link href="/a-propos">Über uns</Link><Link href="/contact">Kontakt</Link></nav><form action="/boutique" className="reference-search" role="search"><input name="q" aria-label="Konsole suchen" placeholder="Produkt oder Marke suchen…"/><button aria-label="Suchen"><SearchIcon className="h-5 w-5"/></button></form><span className="reference-language">DE / {currency}</span><button className="mobile-search" onClick={()=>setSearch(true)} aria-label="Suche öffnen"><SearchIcon className="h-5 w-5"/></button><Link href="/panier" className="reference-cart" aria-label={`Warenkorb${hydrated ? `, ${itemCount} Artikel` : ""}`}><BagIcon className="h-6 w-6"/>{hydrated && itemCount>0 && <span key={itemCount} className="badge-pop">{itemCount}</span>}</Link><button className="mobile-search" onClick={()=>setMenu(true)} aria-label="Menü öffnen"><MenuIcon className="h-6 w-6"/></button></div></header><MobileMenu open={menu} onClose={()=>setMenu(false)} categories={categories}/><SearchOverlay open={search} onClose={()=>setSearch(false)}/></>;
}

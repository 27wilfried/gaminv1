import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { gamingImage } from "@/lib/gaming";
export const metadata: Metadata = { title: "Die Welt von PLAYER ONE", description: "Konsolen und Spielwelten zum Entdecken in deinem eigenen Tempo." };
export default function AboutPage() {
 return <div className="gaming-store"><div className="shell py-16"><div className="grid items-center gap-12 md:grid-cols-2"><div><p className="gaming-kicker">PLAYER ONE / UNSERE WELT</p><h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight md:text-6xl">Das Spiel beginnt<br />mit dir.</h1><p className="mt-6 text-sm leading-8 text-muted">Eine Welt zum Entdecken, ein Abenteuer zum Teilen oder eine neue Art zu spielen: Deine Konsole ist der Ausgangspunkt. PLAYER ONE macht die Wahl einfacher — mit Navigation nach Plattform und klar angezeigtem Zustand.</p><p className="mt-4 text-sm leading-8 text-muted">Vergleiche neue und generalüberholte Konsolen, schau dir die Produktseiten an und stelle deine Auswahl im Warenkorb zusammen. Diese Vorschau verwendet Demo-Produkte und Demo-Preise.</p><Link href="/boutique" className="gaming-cta mt-8">Konsolen entdecken ↗</Link></div><div className="relative aspect-square overflow-hidden rounded-sm"><Image src={gamingImage.src} alt={gamingImage.alt} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" /></div></div></div></div>;
}


"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { PointerEvent } from "react";
import styles from "./HeroConceptOne.module.css";

export default function HeroConceptOne() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setActiveSlide((slide) => (slide === 0 ? 1 : 0)), 7500);
    return () => window.clearInterval(timer);
  }, []);

  function moveController(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty("--tilt-x", `${-y * 8}deg`);
    event.currentTarget.style.setProperty("--tilt-y", `${x * 10}deg`);
    event.currentTarget.style.setProperty("--shift-x", `${x * 12}px`);
    event.currentTarget.style.setProperty("--shift-y", `${y * 10}px`);
  }

  function resetController(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.setProperty("--tilt-x", "0deg");
    event.currentTarget.style.setProperty("--tilt-y", "0deg");
    event.currentTarget.style.setProperty("--shift-x", "0px");
    event.currentTarget.style.setProperty("--shift-y", "0px");
  }

  return (
    <section className={styles.showcase} aria-labelledby="hero-concept-title">
      <div className={styles.frame}>
        <div className={styles.scene} onPointerMove={moveController} onPointerLeave={resetController}>
          <header className={styles.topbar}>
            <Link className={styles.brand} href="/" aria-label="Player One – Startseite">LUMIXA<span>®</span></Link>
            <nav className={styles.nav} aria-label="Kategorien">
              <Link href="/categorie/playstation">PlayStation</Link>
              <Link href="/categorie/xbox">Xbox</Link>
              <Link href="/categorie/nintendo">Nintendo</Link>
              <Link href="/boutique?q=reconditionnee">Refurbished</Link>
              <Link href="/boutique">Alle Konsolen</Link>
              <Link href="/contact">Beratung &amp; Kontakt</Link>
            </nav>
            <Link href="/boutique" className={styles.startLink}>Jetzt entdecken <span>↗</span></Link>
          </header>

          <aside className={styles.community}>
            <strong>80K<span>+</span></strong>
            <span>Spieler weltweit</span>
            <div className={styles.avatars} aria-hidden="true"><i>J</i><i>M</i><i>K</i></div>
            <p>Vertraut von<br />leidenschaftlichen Spielern</p>
          </aside>

          <div className={styles.controlBadge} aria-label="Präzisionskontrolle: 92 Prozent">
            <span>Präzision</span><strong>92<span>%</span></strong>
          </div>

          <div className={styles.gameCard}>
            <div className={styles.gameCardHeading}><span>Rennspiel</span><span>2026</span></div>
            <Image src="/images/reference/setup.jpg" alt="Stimmungsvolles Gaming-Setup" fill sizes="150px" />
            <span className={styles.gameCardIndex}>[01 / 04]</span>
          </div>

          <div className={styles.headline}>
            <span className={styles.headlineCore}>CORE</span>
            <h2 id="hero-concept-title" className={styles.headlinePlay}>PLAY</h2>
            <p>Das Holiday-Bundle 2026: Next-Gen-Performance, inklusive Controller.<br />Limitierte Stückzahl – jetzt zum Vorzugspreis sichern.</p>
          </div>

          <div className={styles.price}>
            <span>Ab</span><strong>199,99 €</strong><small>inkl. MwSt. · Holiday-Angebot</small>
          </div>

          <div className={styles.productDepth}>
                <span className={styles.lightParticles} aria-hidden="true" />
                <div aria-label="Hero-Bildergalerie" style={{ position: "absolute", zIndex: 12, right: "2%", bottom: "3%", display: "flex", alignItems: "center", gap: 10 }}>
                  <button type="button" aria-label="Vorheriges Bild" onClick={() => setActiveSlide((slide) => (slide === 0 ? 1 : 0))} style={{ width: 34, height: 34, borderRadius: "50%", border: "1px solid #d2a152", background: "#111c", color: "#fff", cursor: "pointer" }}>‹</button>
                  <span aria-live="polite" style={{ color: "#f2d8a6", fontSize: 11, letterSpacing: ".12em" }}>0{activeSlide + 1} / 02</span>
                  <button type="button" aria-label="Nächstes Bild" onClick={() => setActiveSlide((slide) => (slide === 0 ? 1 : 0))} style={{ width: 34, height: 34, borderRadius: "50%", border: "1px solid #d2a152", background: "#111c", color: "#fff", cursor: "pointer" }}>›</button>
                </div>
            <div className={styles.controllerObject}>
              <Image
                  src={activeSlide === 0 ? "/images/gaming/holiday-controller.png" : "/images/gaming/holiday-console-tree.png"}
                  alt={activeSlide === 0 ? "Schwarzer Gaming-Controller mit goldenen Lichtreflexen" : "PS5-Konsole mit Controller, geschmücktem Weihnachtsbaum und Geschenken"}
                fill
                priority={false}
                sizes="(max-width: 700px) 90vw, 52vw"
                  className={styles.controllerImage}
              />
              <span className={styles.christmasHat} aria-hidden="true"><i /><b /></span>
            </div>
          </div>

          <span className={`${styles.orbitPoint} ${styles.orbitLeft}`} aria-hidden="true" />
          <span className={`${styles.orbitPoint} ${styles.orbitBottom}`} aria-hidden="true" />
          <Link href="/boutique" className={styles.buyButton}>Jetzt sichern <span>↗</span></Link>
          <span className={styles.slideCount}>01 <i /> 04</span>
          <div className={styles.floorGlow} aria-hidden="true" />
        </div>
      </div>
      <p className={styles.caption}>Holiday-Edition 2026 · Nur für kurze Zeit</p>
    </section>
  );
}

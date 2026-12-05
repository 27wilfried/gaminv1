"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { HeroSlide } from "@/lib/content";
import { ArrowLeftIcon, ArrowRightIcon, PauseIcon, PlayIcon } from "./Icons";

const SLIDE_DURATION_MS = 7000;
const SWIPE_THRESHOLD_PX = 40;

export type ResolvedHeroSlide = HeroSlide & { href: string; credit?: { label: string; href: string } };

const pad = (n: number) => String(n).padStart(2, "0");

export default function HeroSlider({ slides }: { slides: ResolvedHeroSlide[] }) {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused || userPaused;
  const count = slides.length;
  // Swipe tactile : balayage horizontal = diapositive précédente / suivante.
  const touchStartX = useRef<number | null>(null);

  const go = useCallback((index: number) => setActive(((index % count) + count) % count), [count]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartX.current;
    touchStartX.current = null;
    if (start === null) return;
    const delta = (e.changedTouches[0]?.clientX ?? start) - start;
    if (Math.abs(delta) >= SWIPE_THRESHOLD_PX) go(active + (delta < 0 ? 1 : -1));
  };

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setActive((i) => (i + 1) % count), SLIDE_DURATION_MS);
    return () => clearTimeout(id);
  }, [active, paused, count]);

  if (count === 0) return null;
  const slide = slides[active];

  return (
    <section
      className="terminal-hero on-dark relative isolate overflow-hidden bg-ink-deep"
      aria-roledescription="carrousel"
      aria-label="À la une"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {slides.map((s, i) => {
        const isActive = i === active;
        return (
          <div
            key={s.image.src}
            className={`absolute inset-0 -z-10 transition-opacity duration-[1200ms] ease-in-out ${
              isActive ? "opacity-100" : "opacity-0"
            }`}
            aria-hidden={!isActive}
          >
            <Image
              src={s.image.src}
              alt={s.image.alt}
              fill
              priority={i === 0}
              fetchPriority={i === 0 ? "high" : "low"}
              sizes="100vw"
              className={`object-cover ${isActive ? "animate-ken-burns" : ""}`}
            />
          </div>
        );
      })}

      {/* Overlay: darker on the left (text) and bottom (controls). */}
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(25,28,28,0.2)_0%,rgba(25,28,28,0.12)_42%,rgba(25,28,28,0.05)_78%),linear-gradient(0deg,rgba(20,23,22,0.95)_0%,rgba(20,23,22,0.55)_40%,rgba(20,23,22,0.05)_80%)]"
        aria-hidden="true"
      />

      <div className="shell terminal-hero-content">
        <div
          key={active}
          className="max-w-4xl"
          role="group"
          aria-roledescription="diapositive"
          aria-label={`${active + 1} sur ${count}`}
        >
          <p className="eyebrow flex animate-fade-up items-center gap-3 text-accent">
            <span className="inline-block h-px w-8 bg-accent" aria-hidden="true" />
            {slide.eyebrow}
          </p>
          <h1 className="terminal-title mt-5">
            {slide.title[0]}
            <br />
            {slide.title[1]}
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/85 md:text-base">{slide.text}</p>
          <Link href="/boutique" className="terminal-link mt-7 inline-flex items-center gap-4 text-sm font-semibold">Acheter un conteneur <ArrowRightIcon className="h-5 w-5" /></Link>
        </div>
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 top-6">
          <div className="shell flex items-center justify-between gap-3 pb-4">
            <div className="flex items-center gap-3">
              <p className="text-sm font-medium tabular-nums tracking-[0.12em]" aria-hidden="true">
                <span className="text-white">{pad(active + 1)}</span>
                <span className="text-white/45"> / {pad(count)}</span>
              </p>
              <div className="flex items-center gap-2">
                {slides.map((s, i) => (
                  <button
                    key={s.image.src}
                    type="button"
                    onClick={() => go(i)}
                    className="group relative h-11 w-6 sm:w-10"
                    aria-label={`Afficher la diapositive ${i + 1}`}
                    aria-current={i === active}
                  >
                    <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-white/25" />
                    <span
                      key={i === active ? `${active}-${paused}` : i}
                      className={`absolute left-0 top-1/2 h-[2px] -translate-y-1/2 bg-accent ${
                        i === active ? (paused ? "w-full" : "animate-[hero-progress_7s_linear_both]") : "w-0"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <HeroControl label={userPaused ? "Lancer le défilement" : "Mettre en pause"} onClick={() => setUserPaused((v) => !v)}>
                {userPaused ? <PlayIcon className="h-4 w-4" /> : <PauseIcon className="h-4 w-4" />}
              </HeroControl>
              <HeroControl label="Diapositive précédente" onClick={() => go(active - 1)}>
                <ArrowLeftIcon className="h-4 w-4" />
              </HeroControl>
              <HeroControl label="Diapositive suivante" onClick={() => go(active + 1)}>
                <ArrowRightIcon className="h-4 w-4" />
              </HeroControl>
            </div>
          </div>
          {slide.credit && <div className="shell pt-1 text-right text-[10px] text-white/70"><a href={slide.credit.href} target="_blank" rel="noreferrer" className="rounded-full bg-black/40 px-3 py-2 underline underline-offset-4">Image : {slide.credit.label}</a></div>}
        </div>
      )}
    </section>
  );
}

function HeroControl({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur transition-colors hover:bg-accent hover:text-ink"
    >
      {children}
    </button>
  );
}

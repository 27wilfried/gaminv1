"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { HeroSlide } from "@/lib/content";
import { ArrowLeftIcon, ArrowRightIcon, PauseIcon, PlayIcon } from "./Icons";

const SLIDE_DURATION_MS = 6000;

export type ResolvedHeroSlide = HeroSlide & { href: string };

const pad = (n: number) => String(n).padStart(2, "0");

export default function HeroSlider({ slides }: { slides: ResolvedHeroSlide[] }) {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const paused = hovered || userPaused;
  const count = slides.length;

  const go = useCallback((index: number) => setActive(((index % count) + count) % count), [count]);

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
      className="on-dark relative isolate h-[min(88svh,640px)] min-h-[520px] overflow-hidden bg-ink-deep md:h-[clamp(680px,78vh,750px)]"
      aria-roledescription="carrousel"
      aria-label="À la une"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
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
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,8,8,0.82)_0%,rgba(8,8,8,0.55)_42%,rgba(8,8,8,0.1)_78%),linear-gradient(0deg,rgba(8,8,8,0.6)_0%,rgba(8,8,8,0)_40%)]"
        aria-hidden="true"
      />

      <div className="shell flex h-full flex-col justify-end pb-24 md:justify-center md:pb-0">
        <div
          key={active}
          className="max-w-2xl"
          role="group"
          aria-roledescription="diapositive"
          aria-label={`${active + 1} sur ${count}`}
        >
          <p className="eyebrow flex animate-fade-up items-center gap-3 text-accent">
            <span className="inline-block h-px w-8 bg-accent" aria-hidden="true" />
            {slide.eyebrow}
          </p>
          {/* The page's <h1> is set by the home page; slide titles are section headings. */}
          <h2 className="display-xl mt-6 animate-fade-up [animation-delay:100ms]">
            {slide.title[0]}
            <br />
            {slide.title[1]}
          </h2>
          <p className="lead mt-6 max-w-md animate-fade-up text-white/80 [animation-delay:200ms]">{slide.text}</p>
          <div className="mt-9 animate-fade-up [animation-delay:300ms]">
            <Link href={slide.href} className="btn btn-primary">
              {slide.cta.label}
              <ArrowRightIcon className="btn-arrow h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-0">
          <div className="shell flex items-center justify-between gap-6 pb-7 md:pb-9">
            <div className="flex items-center gap-5">
              <p className="text-sm font-medium tabular-nums tracking-[0.12em]" aria-hidden="true">
                <span className="text-white">{pad(active + 1)}</span>
                <span className="text-white/45"> / {pad(count)}</span>
              </p>
              <div className="hidden items-center gap-2 sm:flex">
                {slides.map((s, i) => (
                  <button
                    key={s.image.src}
                    type="button"
                    onClick={() => go(i)}
                    className="group relative h-6 w-10"
                    aria-label={`Afficher la diapositive ${i + 1}`}
                    aria-current={i === active}
                  >
                    <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-white/25" />
                    <span
                      key={i === active ? `${active}-${paused}` : i}
                      className={`absolute left-0 top-1/2 h-[2px] -translate-y-1/2 bg-accent ${
                        i === active ? (paused ? "w-full" : "animate-[hero-progress_6s_linear_both]") : "w-0"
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
      className="inline-flex h-11 w-11 items-center justify-center border border-white/30 text-white transition-colors hover:border-white hover:bg-white hover:text-ink"
    >
      {children}
    </button>
  );
}

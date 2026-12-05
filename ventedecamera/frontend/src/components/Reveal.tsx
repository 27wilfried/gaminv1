"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Subtle fade + slide-up when the block scrolls into view. Content is rendered
 * visible on the server (no-JS and above-the-fold content never flash); only
 * blocks that start below the fold are hidden, then revealed once.
 */
export default function Reveal({
  children,
  className = "",
  delay = 0,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  /** Delay in ms, to stagger siblings. */
  delay?: number;
  as?: "div" | "section" | "li" | "article";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [state, setState] = useState<"idle" | "pending" | "in">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;

    setState("pending");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("in");
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const stateClass = state === "pending" ? "reveal-pending" : state === "in" ? "reveal-in" : "";

  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={`${stateClass} ${className}`}
      style={state === "in" && delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}

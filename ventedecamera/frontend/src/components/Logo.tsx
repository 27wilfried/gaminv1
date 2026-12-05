import Link from "next/link";
import { site } from "@/lib/site";

/** Aperture mark — same geometry as app/icon.svg and the PDF receipt logo. */
export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-hidden="true" focusable="false">
      <rect width="32" height="32" fill="#141829" />
      <path d="M8 10h16l4 12-3 2-5-5h-8l-5 5-3-2z" fill="none" stroke="#ffffff" strokeWidth="1.5" />
      <path d="M9 14h6m-3-3v6m8-3h3" stroke="#d83230" strokeWidth="2" />
    </svg>
  );
}

export default function Logo({
  tone = "dark",
  onClick,
}: {
  /** "dark" = black text for light backgrounds, "light" = white text for dark ones. */
  tone?: "dark" | "light";
  onClick?: () => void;
}) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className={`group inline-flex shrink-0 items-center gap-2.5 sm:gap-3 ${tone === "light" ? "text-white" : "text-ink"}`}
      aria-label={`${site.name} — Start`}
    >
      <LogoMark className={`h-8 w-8 ${tone === "light" ? "outline outline-1 outline-white/25" : ""}`} />
      <span className="whitespace-nowrap text-[12px] font-bold uppercase leading-none tracking-[0.08em] max-[339px]:text-[11px] max-[339px]:tracking-[0.05em] min-[380px]:text-[13px] min-[380px]:tracking-[0.12em] sm:text-[15px] sm:tracking-[0.16em]">
        PLAYER <span className="text-accent">ONE</span>
      </span>
    </Link>
  );
}

import Link from "next/link";
import { ArrowRightIcon } from "./Icons";

export default function SectionHeading({
  eyebrow,
  title,
  text,
  link,
  id,
  align = "left",
}: {
  eyebrow: string;
  title: React.ReactNode;
  text?: React.ReactNode;
  link?: { href: string; label: string };
  /** id of the heading, for aria-labelledby on the section. */
  id?: string;
  align?: "left" | "center";
}) {
  return (
    <div
      className={`flex flex-col gap-6 ${
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between"
      }`}
    >
      <div className={align === "center" ? "max-w-2xl" : "max-w-3xl"}>
        <p className="eyebrow flex items-center gap-3 text-muted">
          <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
          {eyebrow}
        </p>
        <h2 id={id} className="display-lg mt-5">
          {title}
        </h2>
        {text && <p className="lead mt-5 max-w-xl text-muted">{text}</p>}
      </div>
      {link && (
        <Link
          href={link.href}
          className="nav-link group inline-flex shrink-0 items-center gap-2 text-ink"
        >
          <span className="link-underline">{link.label}</span>
          <ArrowRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

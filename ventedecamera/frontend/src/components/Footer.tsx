import Link from "next/link";
import { addressLines, infoLinks, legalInfoLinks, legalLinks, site, telHref } from "@/lib/site";
import type { Category, SiteSettings } from "@/lib/types";
import { MailIcon, PhoneIcon, PinIcon } from "./Icons";
import Logo from "./Logo";
import NewsletterForm from "./NewsletterForm";

export default function Footer({ categories, settings }: { categories: Category[]; settings: SiteSettings }) {
  const shopLinks = [
    ...categories.slice(0, 5).map((c) => ({ href: `/categorie/${c.slug}`, label: c.name })),
    { href: "/boutique", label: "Ganzer Katalog" },
  ];
  const [taglineStart, ...taglineRest] = settings.tagline?.split(/(?<=\.)\s+/) ?? [];
  const address = addressLines(settings);

  return (
    <footer className="on-dark text-white"><div className="reference-footer-news"><div className="shell"><div><h2>BLEIB IM SPIEL</h2><p>Die Neuheiten aus dem Katalog, direkt in dein Postfach.</p></div><NewsletterForm /></div></div>
      <div className="shell grid gap-14 py-12 md:grid-cols-2 lg:grid-cols-[1.3fr_0.9fr_0.9fr_1fr_1.1fr] lg:gap-10 lg:py-14">
        <div>
          <Logo tone="light" />
          {settings.legalName && <p className="mt-4 text-sm text-white/70">{settings.legalName}</p>}
          {taglineStart && (
            <p className="mt-8 text-[28px] font-semibold leading-[1.1] tracking-tight lg:text-[32px]">
              {taglineStart.trim()}
              {taglineRest.length > 0 && (
                <>
                  <br />
                  <span className="text-white/50">{taglineRest.join(" ").trim()}</span>
                </>
              )}
            </p>
          )}
          {(address.length > 0 || settings.phone || settings.email || settings.openingHours) && (
            <address className="mt-8 space-y-3 text-sm not-italic leading-relaxed text-white/75">
              {address.length > 0 && (
                <p className="flex gap-3">
                  <PinIcon className="mt-0.5 h-4 w-4 text-accent" />
                  <span>
                    {address.map((line, i) => (
                      <span key={i} className="block">
                        {line}
                      </span>
                    ))}
                  </span>
                </p>
              )}
              {settings.phone && (
                <p>
                  <a href={telHref(settings.phone)} className="flex items-center gap-3 transition-colors hover:text-white">
                    <PhoneIcon className="h-4 w-4 text-accent" />
                    {settings.phone}
                  </a>
                </p>
              )}
              {settings.email && (
                <p>
                  <a href={`mailto:${settings.email}`} className="flex items-center gap-3 transition-colors hover:text-white">
                    <MailIcon className="h-4 w-4 text-accent" />
                    <span className="link-underline">{settings.email}</span>
                  </a>
                </p>
              )}
              {settings.openingHours && <p className="whitespace-pre-line">{settings.openingHours}</p>}
            </address>
          )}
        </div>

        <FooterColumn title="Shop" links={shopLinks} />
        <FooterColumn title="Informationen" links={infoLinks} />
        <FooterColumn title="Rechtliche Informationen" links={legalInfoLinks} />

        <div>
          <h2 className="eyebrow text-accent">Bildmaterial</h2>
          <p className="mt-5 text-sm leading-relaxed text-white/70">
            Bildmotive und Illustrationen aus den Spielwelten.
          </p>
          <div className="mt-5">
            <Link href="/credits-images" className="text-xs underline">Bildnachweise</Link>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="shell flex flex-col gap-4 py-6 text-xs text-white/50 md:flex-row md:items-center md:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {site.name}.
            {settings.uid && <span className="ml-3 whitespace-nowrap">IDE {settings.uid}</span>}
          </p>
          <ul className="flex flex-wrap gap-x-6">
            {legalLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-block py-1.5 transition-colors hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="eyebrow text-accent">{title}</h2>
      <ul className="mt-4 space-y-1">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="inline-block py-1 text-[15px] text-white/75 transition-colors hover:text-white">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}


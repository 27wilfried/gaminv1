import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ContactForm from "@/components/ContactForm";
import { ArrowRightIcon, ClockIcon, MailIcon, PhoneIcon, PinIcon } from "@/components/Icons";
import PageHeader from "@/components/PageHeader";
import { getSiteSettings } from "@/lib/api";
import { gamingImage as contactImage } from "@/lib/gaming";
import { pageMetadata } from "@/lib/seo";
import { addressLines, telHref } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Kontakt",
  description:
    "Beratung bei der Konsolenwahl oder eine Frage zu deiner Bestellung? Kontaktiere PLAYER ONE.",
  path: "/contact",
});

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const address = addressLines(settings);

  return (
    <>
      <PageHeader
        eyebrow="Kontakt"
        title="Brauchst du Unterstützung?"
        lead="Eine Frage zu einer Konsole, ihrem Zustand oder deiner Bestellung? Unser Formular hilft dir weiter."
      />

      <div className="shell grid gap-16 border-t border-line pb-24 pt-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-24 lg:pb-32 lg:pt-16">
        <section aria-label="Kontaktformular">
          <ContactForm />
        </section>

        <aside className="space-y-10">
          <div className="relative aspect-[4/3] overflow-hidden bg-cream">
            <Image src={contactImage.src} alt={contactImage.alt} fill sizes="(min-width: 1024px) 35vw, 100vw" className="object-cover" />
          </div>

          <dl className="space-y-6 border-t border-line pt-8">
            {settings.legalName && <div><dt className="field-label">Unternehmen</dt><dd>{settings.legalName}</dd></div>}
            {settings.email && (
              <div>
                <dt className="field-label">Per E-Mail</dt>
                <dd>
                  <a href={`mailto:${settings.email}`} className="inline-flex items-center gap-2 text-lg font-medium">
                    <MailIcon className="h-5 w-5" />
                    <span className="link-underline">{settings.email}</span>
                  </a>
                </dd>
              </div>
            )}
            {settings.phone && (
              <div>
                <dt className="field-label">Telefonisch</dt>
                <dd>
                  <a href={telHref(settings.phone)} className="inline-flex items-center gap-2 text-lg font-medium">
                    <PhoneIcon className="h-5 w-5" />
                    {settings.phone}
                  </a>
                </dd>
              </div>
            )}
            {address.length > 0 && (
              <div>
                <dt className="field-label">Adresse</dt>
                <dd className="flex gap-2 leading-relaxed">
                  <PinIcon className="mt-0.5 h-5 w-5" />
                  <address className="not-italic">
                    {address.map((line, i) => (
                      <span key={i} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                </dd>
              </div>
            )}
            {settings.openingHours && (
              <div>
                <dt className="field-label">Öffnungszeiten</dt>
                <dd className="flex gap-2 leading-relaxed">
                  <ClockIcon className="mt-0.5 h-5 w-5" />
                  {settings.openingHours}
                </dd>
              </div>
            )}
            <div>
              <dt className="field-label">Eine Frage zu deiner Bestellung?</dt>
              <dd className="leading-relaxed text-muted">
                Gib deine Bestellreferenz (8 Zeichen, per E-Mail erhalten) in deiner Nachricht an: Wir
                finden sie sofort.
              </dd>
            </div>
          </dl>

          <ul className="border-t border-line">
            {[
              { href: "/livraison", label: "Versand & Zahlung" },
              { href: "/lieferablauf", label: "Lieferablauf" },
              { href: "/retours", label: "Rückgaben & Erstattungen" },
            ].map((link) => (
              <li key={link.href} className="border-b border-line">
                <Link href={link.href} className="group flex items-center justify-between py-4 font-medium">
                  {link.label}
                  <ArrowRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import FinalCta from "@/components/FinalCta";
import { ArrowRightIcon } from "@/components/Icons";
import Reveal from "@/components/Reveal";
import { fetchCategories, getSiteSettings } from "@/lib/api";
import { aboutImages } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = pageMetadata({
  title: "À propos",
  description:
    "Numérique Photo sélectionne appareils photo et accessoires pour les photographes et créateurs de contenu. Découvrez notre vision.",
  path: "/a-propos",
  image: { url: aboutImages.hero.src, alt: aboutImages.hero.alt },
});

const principles = (currency: string) => [
  {
    title: "Sélectionner",
    text: "Plutôt qu'un catalogue sans fin, une sélection lisible : des boîtiers, des optiques et des accessoires choisis pour ce qu'ils apportent réellement à l'image.",
  },
  {
    title: "Conseiller",
    text: "Un doute entre deux focales, une question de compatibilité ? Écrivez-nous avant d'acheter : nous prenons le temps de vous répondre.",
  },
  {
    title: "Rester transparent",
    text: `Prix en ${currency}, frais de livraison affichés avant la commande et un récapitulatif PDF envoyé immédiatement.`,
  },
];

export default async function AboutPage() {
  const [categories, settings] = await Promise.all([fetchCategories().catch(() => []), getSiteSettings()]);

  return (
    <>
      <section className="on-dark relative isolate flex min-h-[560px] items-end overflow-hidden bg-ink lg:min-h-[680px]">
        <Image src={aboutImages.hero.src} alt="" fill priority sizes="100vw" className="-z-10 object-cover" />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(8,8,8,0.85)_0%,rgba(8,8,8,0.2)_60%),linear-gradient(90deg,rgba(8,8,8,0.55)_0%,rgba(8,8,8,0)_60%)]"
          aria-hidden="true"
        />
        <div className="shell pb-14 lg:pb-20">
          <p className="eyebrow flex items-center gap-3 text-accent">
            <span className="inline-block h-px w-8 bg-accent" aria-hidden="true" />
            À propos
          </p>
          <h1 className="display-xl mt-6 max-w-3xl">
            L&apos;image est notre
            <br />
            point de départ.
          </h1>
        </div>
      </section>

      <section className="shell grid gap-10 py-20 lg:grid-cols-2 lg:gap-24 lg:py-32">
        <Reveal>
          <p className="display-md">
            Numérique Photo est née d&apos;une conviction simple : le bon équipement libère la créativité.
          </p>
        </Reveal>
        <Reveal delay={120} className="space-y-5 text-[17px] leading-relaxed text-[#333] lg:pt-2">
          <p>
            Photographes passionnés, professionnels de l&apos;image, vidéastes ou créateurs de contenu : chacun a
            une vision. Notre rôle est de vous aider à trouver les outils qui lui donnent forme, sans vous noyer
            sous les références.
          </p>
          <p>
            Appareils photo Canon, Fujifilm, Sony, Nikon et Panasonic, et leurs accessoires : la boutique est pensée
            pour être parcourue simplement, avec des fiches produit claires et des prix affichés en francs suisses.
          </p>
        </Reveal>
      </section>

      <section aria-labelledby="titre-principes" className="bg-cream">
        <div className="shell py-20 lg:py-32">
          <h2 id="titre-principes" className="eyebrow flex items-center gap-3 text-muted">
            <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
            Notre façon de travailler
          </h2>
          <ol className="mt-12 grid gap-px bg-line md:grid-cols-3">
            {principles(settings.currency).map((p, i) => (
              <Reveal as="li" key={p.title} delay={i * 100} className="bg-cream pb-2 md:pr-10">
                <p className="text-sm font-semibold tabular-nums text-muted">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-6 text-2xl font-semibold tracking-tight">{p.title}</h3>
                <p className="mt-4 leading-relaxed text-muted">{p.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="shell grid gap-4 py-20 sm:grid-cols-2 lg:gap-6 lg:py-32">
        <figure>
          <div className="relative aspect-[4/5] overflow-hidden bg-cream">
            <Image src={aboutImages.street.src} alt={aboutImages.street.alt} fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
          </div>
          <figcaption className="mt-3 text-sm text-muted">Sur le terrain.</figcaption>
        </figure>
        <figure className="sm:mt-24">
          <div className="relative aspect-[4/5] overflow-hidden bg-cream">
            <Image src={aboutImages.still.src} alt={aboutImages.still.alt} fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
          </div>
          <figcaption className="mt-3 text-sm text-muted">Jusqu&apos;au tirage.</figcaption>
        </figure>
      </section>

      {categories.length > 0 && (
        <section aria-labelledby="titre-univers" className="border-t border-line">
          <div className="shell py-20 lg:py-28">
            <h2 id="titre-univers" className="display-md">
              Nos univers.
            </h2>
            <ul className="mt-10 border-t border-line">
              {categories.map((c) => (
                <li key={c.slug} className="border-b border-line">
                  <Link
                    href={`/categorie/${c.slug}`}
                    className="group flex items-center justify-between gap-6 py-6 transition-colors hover:bg-cream/60 sm:px-4"
                  >
                    <span className="text-2xl font-semibold tracking-tight sm:text-3xl">{c.name}</span>
                    <span className="flex items-center gap-4 text-sm text-muted">
                      <span className="hidden max-w-md text-right sm:block">{c.description}</span>
                      <ArrowRightIcon className="h-5 w-5 shrink-0 text-ink transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <FinalCta />
    </>
  );
}

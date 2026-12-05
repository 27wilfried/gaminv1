import Image from "next/image";
import Link from "next/link";
import { editorialImage } from "@/lib/content";
import { ArrowRightIcon } from "./Icons";
import Reveal from "./Reveal";

export default function EditorialSection() {
  return (
    <section aria-labelledby="titre-editorial" className="on-dark bg-ink">
      <div className="grid lg:min-h-[720px] lg:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden lg:aspect-auto">
          <Image
            src={editorialImage.src}
            alt={editorialImage.alt}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>

        <div className="flex items-center px-4 py-20 sm:px-6 lg:px-20 lg:py-24 xl:px-28">
          <Reveal className="max-w-lg">
            <p className="eyebrow flex items-center gap-3 text-accent">
              <span className="inline-block h-px w-8 bg-accent" aria-hidden="true" />
              Unser Universum
            </p>
            <h2 id="titre-editorial" className="display-xl mt-6">
              Das Spiel beginnt hier.
            </h2>
            <p className="lead mt-6 text-[#e9e4da]">
              Wähle die Ausrüstung, mit der du deine Vision umsetzt. Ein verlässliches Gehäuse,
              eine Optik mit Charakter, perfekt gesetztes Licht: Jede Entscheidung zeigt sich im
              finalen Bild.
            </p>
            <Link href="/boutique" className="btn btn-outline-light mt-10">
              Entdecken
              <ArrowRightIcon className="btn-arrow h-4 w-4" />
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

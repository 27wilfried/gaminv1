import Link from "next/link";
import { ArrowRightIcon } from "./Icons";
import Reveal from "./Reveal";

export default function FinalCta() {
  return (
    <section aria-labelledby="titre-cta" className="bg-accent text-ink">
      <Reveal className="shell flex flex-col items-start gap-10 py-20 lg:flex-row lg:items-end lg:justify-between lg:py-28">
        <div>
          <p className="eyebrow">Bereit loszulegen?</p>
          <h2 id="titre-cta" className="display-xl mt-6">
            Finde die Ausrüstung,
            <br />
            die zu deiner Vision passt.
          </h2>
        </div>
        <Link href="/boutique" className="btn btn-dark shrink-0 [--focus:var(--color-ink)]">
          Shop entdecken
          <ArrowRightIcon className="btn-arrow h-4 w-4 text-accent" />
        </Link>
      </Reveal>
    </section>
  );
}

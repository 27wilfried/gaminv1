import { containerDemo } from "@/lib/demo";
import PageHeader from "./PageHeader";

export type LegalSection = { id: string; title: string; content: React.ReactNode };

/** Shared layout for legal / information pages: sticky table of contents + sections. */
export default function LegalPage({
  eyebrow,
  title,
  lead,
  updated,
  sections,
}: {
  eyebrow: string;
  title: string;
  lead?: React.ReactNode;
  /** « Dernière mise à jour » label. */
  updated?: string;
  sections: LegalSection[];
}) {
  return (
    <>
      {containerDemo && <div className="shell pt-8"><p className="border border-line bg-cream p-4 text-sm leading-6">Demo-Vorschau von PLAYER ONE: Bestellungen und Zahlungen sind deaktiviert. Diese Informationen beschreiben die geplante Funktionsweise der Boutique; aus einem Test des Warenkorbs entsteht kein Kauf und keine Lieferung. Kontakt- und Anmeldeformulare können weiterhin die eingegebenen Daten übermitteln.</p></div>}
      <PageHeader eyebrow={eyebrow} title={title} lead={lead}>
        {updated && <p className="mt-6 text-sm text-muted">Zuletzt aktualisiert: {updated}</p>}
      </PageHeader>
      <div className="shell grid grid-cols-1 gap-12 border-t border-line pb-24 pt-12 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-20 lg:pb-32 lg:pt-16">
        <nav aria-label="Inhaltsverzeichnis" className="hidden lg:block">
          <ol className="sticky top-28 space-y-3 text-sm">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex gap-3 text-muted transition-colors hover:text-ink">
                  <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-3xl space-y-12">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-titre`} className="scroll-mt-28">
              <h2 id={`${s.id}-titre`} className="flex gap-4 text-xl font-semibold tracking-tight">
                <span className="text-muted tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </h2>
              <div className="mt-4 space-y-4 leading-relaxed text-[#333] [overflow-wrap:anywhere] [&_a]:underline [&_a]:underline-offset-4">
                {s.content}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

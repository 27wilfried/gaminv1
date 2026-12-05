const row1 = [
  { label: "hp", cls: "bd-hp" },
  { label: "KOORUI", cls: "bd-koorui" },
  { label: "SAMSUNG", cls: "bd-samsung" },
  { label: "acer", cls: "bd-acer" },
  { label: "msi", cls: "bd-msi" },
  { label: "GIGABYTE", cls: "bd-gigabyte" },
  { label: "ASUS", cls: "bd-asus" },
];
const row2 = [
  { label: "AMD", cls: "bd-amd" },
  { label: "intel", cls: "bd-intel" },
  { label: "G-MASTER", cls: "bd-gmaster" },
  { label: "BenQ", cls: "bd-benq" },
  { label: "be quiet!", cls: "bd-bequiet" },
  { label: "THRUSTMASTER", cls: "bd-thrustmaster" },
];

export default function PartnerBrands() {
  return (
    <section className="partner-strip" aria-label="Offizielle Partner und Hersteller">
      <div className="shell">
        <p className="partner-heading">Offizielle Partner &amp; Hersteller</p>
        <div className="partner-card">
          {[row1, row2].map((row, i) => (
            <ul key={i}>
              {row.map((b) => (
                <li key={b.label} className={`brand-logo ${b.cls}`}>{b.label}</li>
              ))}
              {i === 1 && (
                <li className="brand-more">
                  <span className="brand-more-plus" aria-hidden="true">+</span>
                  Weitere Hersteller
                </li>
              )}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

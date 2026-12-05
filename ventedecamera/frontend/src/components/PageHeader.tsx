export default function PageHeader({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="shell pb-12 pt-14 lg:pb-16 lg:pt-24">
      <p className="eyebrow flex items-center gap-3 text-muted">
        <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
        {eyebrow}
      </p>
      <h1 className="display-xl mt-5 max-w-4xl">{title}</h1>
      {lead && <p className="lead mt-6 max-w-2xl text-muted">{lead}</p>}
      {children}
    </header>
  );
}

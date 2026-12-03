export function AdminHeading({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-serif text-3xl text-[color:var(--purple-deep)] sm:text-4xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl font-sans text-sm text-[color:var(--ink-muted)]">{description}</p>}
      </div>
      {children}
    </div>
  );
}

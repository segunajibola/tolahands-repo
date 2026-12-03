import { Container } from "@/components/ui/Container";

/** Title band at the top of inner pages (About, Services, Gallery …). */
export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="border-b border-[color:var(--border-soft)] bg-[color:var(--purple-soft)]/30">
      <Container className="flex flex-col items-center gap-4 py-16 text-center sm:py-20">
        <span className="font-sans text-xs font-medium uppercase tracking-[0.3em] text-[color:var(--purple)]">
          {eyebrow}
        </span>
        <h1 className="max-w-3xl font-serif text-4xl text-[color:var(--purple-deep)] sm:text-6xl">{title}</h1>
        {description && (
          <p className="max-w-2xl font-sans text-base text-[color:var(--ink-muted)] sm:text-lg">{description}</p>
        )}
        {children}
      </Container>
    </section>
  );
}

import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center" ? "items-center text-center" : "items-start text-left",
        className,
      )}
    >
      {eyebrow && (
        <span className="font-sans text-xs font-medium uppercase tracking-[0.3em] text-[color:var(--purple)]">
          {eyebrow}
        </span>
      )}
      <h2 className="font-serif text-4xl text-[color:var(--purple-deep)] sm:text-5xl">
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "font-sans text-base text-[color:var(--ink-muted)] sm:text-lg",
            align === "center" ? "max-w-2xl" : "max-w-xl",
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}

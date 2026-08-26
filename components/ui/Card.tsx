import { cn } from "@/lib/utils";

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-6 shadow-sm shadow-[color:var(--purple-soft)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

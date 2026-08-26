import { cn } from "@/lib/utils";

const fieldClasses =
  "w-full rounded-xl border border-[color:var(--border-soft)] bg-white px-4 py-3 font-sans text-sm text-[color:var(--ink)] outline-none transition-colors placeholder:text-[color:var(--ink-muted)] focus:border-[color:var(--purple)]";

function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label
      htmlFor={htmlFor}
      className="font-sans text-xs font-medium uppercase tracking-[0.15em] text-[color:var(--ink-muted)]"
    >
      {children}
    </label>
  );
}

export function TextField({
  id,
  label,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <input id={id} name={id} className={cn(fieldClasses, className)} {...props} />
    </div>
  );
}

export function TextAreaField({
  id,
  label,
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { id: string; label: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <textarea id={id} name={id} className={cn(fieldClasses, "min-h-28 resize-y", className)} {...props} />
    </div>
  );
}

export function SelectField({
  id,
  label,
  options,
  placeholder = "Select an option",
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  id: string;
  label: string;
  options: string[];
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} name={id} className={cn(fieldClasses, className)} {...props}>
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

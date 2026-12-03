import { cn } from "@/lib/utils";

export const fieldClasses =
  "w-full rounded-xl border border-[color:var(--border-soft)] bg-white px-4 py-3 font-sans text-sm text-[color:var(--ink)] outline-none transition-colors placeholder:text-[color:var(--ink-muted)] focus:border-[color:var(--purple)] aria-[invalid=true]:border-red-500";

export function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label
      htmlFor={htmlFor}
      className="font-sans text-xs font-medium uppercase tracking-[0.15em] text-[color:var(--ink-muted)]"
    >
      {children}
    </label>
  );
}

export function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: React.ReactNode }) {
  if (error) {
    return (
      <p id={`${id}-message`} className="font-sans text-xs text-red-600">
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={`${id}-message`} className="font-sans text-xs text-[color:var(--ink-muted)]">
        {hint}
      </p>
    );
  }
  return null;
}

type Extra = { id: string; label: string; error?: string; hint?: React.ReactNode };

function describedBy(id: string, error?: string, hint?: React.ReactNode) {
  return error || hint ? `${id}-message` : undefined;
}

export function TextField({
  id,
  label,
  error,
  hint,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & Extra) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(fieldClasses, className)}
        {...props}
      />
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}

export function TextAreaField({
  id,
  label,
  error,
  hint,
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & Extra) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <textarea
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(fieldClasses, "min-h-28 resize-y", className)}
        {...props}
      />
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}

export function SelectField({
  id,
  label,
  options,
  placeholder = "Select an option",
  error,
  hint,
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> &
  Extra & {
    options: (string | { value: string; label: string })[];
    placeholder?: string;
  }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(fieldClasses, className)}
        {...props}
      >
        <option value="" disabled={props.required}>
          {placeholder}
        </option>
        {options.map((option) => {
          const { value, label: text } = typeof option === "string" ? { value: option, label: option } : option;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import {
  createService,
  deleteService,
  reorderServices,
  setServiceVisible,
  updateService,
  type SettingsResult,
} from "@/lib/actions/settings";
import { cn } from "@/lib/utils";
import type { ServiceRow } from "@/types/database";

const iconButton =
  "flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--border-soft)] bg-white text-[color:var(--ink)] transition-colors hover:border-[color:var(--purple)] hover:text-[color:var(--purple)] disabled:opacity-40";

function ServiceForm({
  idPrefix,
  service,
  pending,
  errors,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  service?: ServiceRow;
  pending: boolean;
  errors: Record<string, string>;
  submitLabel: string;
  onSubmit: (formData: FormData) => void;
  onCancel?: () => void;
}) {
  return (
    <form action={onSubmit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <TextField id={`${idPrefix}-title`} name="title" label="Service name" defaultValue={service?.title ?? ""} maxLength={80} required placeholder="e.g. Traditional Wedding Decoration" error={errors.title} />
        </div>
        <TextField id={`${idPrefix}-price`} name="priceFrom" label="Price from (optional)" defaultValue={service?.price_from ?? ""} maxLength={40} placeholder="e.g. ₦750,000" error={errors.priceFrom} />
      </div>
      <TextAreaField
        id={`${idPrefix}-description`}
        name="description"
        label="Short description (optional)"
        defaultValue={service?.description ?? ""}
        maxLength={300}
        rows={2}
        placeholder="One or two sentences about what's included."
        error={errors.description}
      />
      <label className="flex items-center gap-3 font-sans text-sm text-[color:var(--ink)]">
        <input type="checkbox" name="isActive" defaultChecked={service?.is_active ?? true} className="h-4 w-4 accent-[color:var(--purple)]" />
        Show on the website
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="rounded-full bg-[color:var(--purple)] px-6 py-2.5 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60">
          {pending ? "Saving..." : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-full px-5 py-2.5 font-sans text-sm text-[color:var(--ink-muted)] hover:bg-[color:var(--purple-soft)]">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export function ServicesManager({ services }: { services: ServiceRow[] }) {
  const notify = useToast();
  const [pending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function run(action: () => Promise<SettingsResult>, after?: (result: SettingsResult) => void) {
    startTransition(async () => {
      try {
        const result = await action();
        notify(result);
        setErrors(result.fieldErrors ?? {});
        after?.(result);
      } catch {
        notify({ ok: false, message: "Something went wrong. Please refresh and try again." });
      }
    });
  }

  function move(index: number, to: number) {
    if (to < 0 || to >= services.length) return;
    const ids = services.map((service) => service.id);
    ids.splice(to, 0, ...ids.splice(index, 1));
    run(() => reorderServices(ids));
  }

  function remove(service: ServiceRow) {
    if (!window.confirm(`Delete “${service.title}”? It will be removed from the website.`)) return;
    run(() => deleteService(service.id));
  }

  return (
    <div className={cn("flex flex-col gap-3", pending && "opacity-80")}>
      {services.length === 0 && !adding && (
        <p className="rounded-2xl border border-dashed border-[color:var(--border-soft)] bg-white px-5 py-8 text-center font-sans text-sm text-[color:var(--ink-muted)]">
          No services yet. Add your first one below.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {services.map((service, index) => (
          <li key={service.id} className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5">
            {editingId === service.id ? (
              <ServiceForm
                idPrefix={`service-${service.id}`}
                service={service}
                pending={pending}
                errors={errors}
                submitLabel="Save"
                onSubmit={(formData) => run(() => updateService(service.id, formData), (r) => r.ok && setEditingId(null))}
                onCancel={() => { setEditingId(null); setErrors({}); }}
              />
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-xl text-[color:var(--purple-deep)]">{service.title}</h3>
                    {!service.is_active && (
                      <span className="rounded-full bg-gray-200 px-2.5 py-0.5 font-sans text-xs font-medium text-gray-700">Hidden</span>
                    )}
                    {service.price_from && (
                      <span className="rounded-full bg-[color:var(--purple-soft)] px-2.5 py-0.5 font-sans text-xs font-medium text-[color:var(--purple-deep)]">
                        From {service.price_from}
                      </span>
                    )}
                  </div>
                  {service.description && <p className="mt-1 font-sans text-sm text-[color:var(--ink-muted)]">{service.description}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button type="button" className={iconButton} disabled={pending || index === 0} onClick={() => move(index, index - 1)} aria-label={`Move ${service.title} up`}>
                    <ArrowUp size={16} />
                  </button>
                  <button type="button" className={iconButton} disabled={pending || index === services.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move ${service.title} down`}>
                    <ArrowDown size={16} />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    disabled={pending}
                    onClick={() => run(() => setServiceVisible(service.id, !service.is_active))}
                    aria-label={service.is_active ? `Hide ${service.title}` : `Show ${service.title}`}
                    title={service.is_active ? "Hide from website" : "Show on website"}
                  >
                    {service.is_active ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  <button type="button" className={iconButton} disabled={pending} onClick={() => { setErrors({}); setAdding(false); setEditingId(service.id); }} aria-label={`Edit ${service.title}`} title="Edit">
                    <Pencil size={16} />
                  </button>
                  <button type="button" className={cn(iconButton, "hover:border-red-400 hover:text-red-600")} disabled={pending} onClick={() => remove(service)} aria-label={`Delete ${service.title}`} title="Delete">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      {adding ? (
        <div className="rounded-2xl border border-[color:var(--purple)] bg-white p-5">
          <h3 className="mb-4 font-serif text-xl text-[color:var(--purple-deep)]">New service</h3>
          <ServiceForm
            idPrefix="new-service"
            pending={pending}
            errors={errors}
            submitLabel="Add service"
            onSubmit={(formData) => run(() => createService(formData), (r) => r.ok && setAdding(false))}
            onCancel={() => { setAdding(false); setErrors({}); }}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => { setErrors({}); setEditingId(null); setAdding(true); }}
          className="inline-flex items-center gap-2 self-start rounded-full border border-[color:var(--purple)] px-5 py-2.5 font-sans text-sm font-medium text-[color:var(--purple)] hover:bg-[color:var(--purple)] hover:text-white"
        >
          <Plus size={16} /> Add a service
        </button>
      )}
    </div>
  );
}

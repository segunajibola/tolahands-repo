"use client";

import { useRef, useState, useTransition } from "react";
import { FlaskConical, Send } from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { TextField } from "@/components/ui/FormField";
import { sendOffer, sendTestOffer, type OffersResult } from "@/lib/actions/offers";
import { cn } from "@/lib/utils";
import { estimateCost, formatCost, previewBody, type TemplateInfo, type VariableValue } from "@/lib/whatsapp-templates";

type Props = { templates: TemplateInfo[]; subscribed: number; canTest: boolean };

const inputClass =
  "w-full rounded-xl border border-[color:var(--border-soft)] bg-white px-4 py-2.5 font-sans text-sm text-[color:var(--ink)] outline-none focus:border-[color:var(--purple)]";

export function CampaignForm({ templates, subscribed, canTest }: Props) {
  const notify = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"test" | "send" | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [templateKey, setTemplateKey] = useState("");
  const [values, setValues] = useState<VariableValue[]>([]);

  const template = templates.find((t) => t.key === templateKey) ?? null;
  const cost = estimateCost(subscribed, "marketing");

  function chooseTemplate(key: string) {
    setTemplateKey(key);
    const next = templates.find((t) => t.key === key);
    // Default: first variable is the customer's first name, the rest are fixed text.
    setValues(next ? next.variables.map((_, i) => (i === 0 ? { source: "first_name" } : { source: "text", text: "" })) : []);
    setErrors({});
  }

  function setValue(index: number, value: VariableValue) {
    setValues((list) => list.map((item, i) => (i === index ? value : item)));
  }

  function run(kind: "test" | "send") {
    const form = formRef.current;
    if (!form) return;
    if (kind === "send") {
      const ok = window.confirm(
        `Send this offer to ${subscribed} customer${subscribed === 1 ? "" : "s"} now?\n\nEstimated WhatsApp cost: ${formatCost(cost)}.\nThis can't be undone.`,
      );
      if (!ok) return;
    }
    const formData = new FormData(form);
    setBusy(kind);
    startTransition(async () => {
      try {
        const result: OffersResult = kind === "test" ? await sendTestOffer(formData) : await sendOffer(formData);
        setErrors(result.fieldErrors ?? {});
        notify(result);
        if (kind === "send" && result.ok) {
          form.reset();
          chooseTemplate("");
        }
      } catch {
        notify({ ok: false, message: "Something went wrong. Check the campaign history before trying again." });
      } finally {
        setBusy(null);
      }
    });
  }

  if (templates.length === 0) {
    return (
      <p className="font-sans text-sm text-[color:var(--ink-muted)]">
        No approved marketing templates yet. Create one in WhatsApp Manager (Category: Marketing), wait for Meta to approve it (usually minutes to
        a day), then refresh this page.
      </p>
    );
  }

  return (
    <form ref={formRef} onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-5">
      <TextField id="name" label="Campaign name (only you see this)" required maxLength={100} placeholder="e.g. Christmas 2026 offer" error={errors.name} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="template" className="font-sans text-sm font-medium text-[color:var(--ink)]">
          Approved template
        </label>
        <select id="template" name="template" value={templateKey} onChange={(e) => chooseTemplate(e.target.value)} className={inputClass} required>
          <option value="">Choose a template…</option>
          {templates.map((t) => (
            <option key={t.key} value={t.key} disabled={Boolean(t.unsupported)}>
              {t.name} ({t.language}){t.unsupported ? " — not supported" : ""}
            </option>
          ))}
        </select>
        {errors.template && <p className="font-sans text-xs text-red-600">{errors.template}</p>}
      </div>

      {template && (
        <>
          {template.headerImage && (
            <TextField
              id="headerImage"
              label="Header image link"
              type="url"
              required
              placeholder="https://…"
              hint="Paste the link of a photo, e.g. right-click a gallery image → Copy image address."
              error={errors.headerImage}
            />
          )}

          {template.variables.length > 0 && (
            <fieldset className="flex flex-col gap-3">
              <legend className="font-sans text-sm font-medium text-[color:var(--ink)]">Fill in the template</legend>
              {template.variables.map((variable, index) => {
                const value = values[index] ?? { source: "first_name" };
                return (
                  <div key={variable} className="grid gap-2 sm:grid-cols-[5rem_12rem_1fr] sm:items-center">
                    <code className="font-sans text-sm text-[color:var(--purple-deep)]">{`{{${variable}}}`}</code>
                    <select
                      name={`source_${index}`}
                      value={value.source}
                      onChange={(e) => setValue(index, e.target.value === "text" ? { source: "text", text: "" } : { source: "first_name" })}
                      className={inputClass}
                    >
                      <option value="first_name">Customer&rsquo;s first name</option>
                      <option value="text">Same text for everyone</option>
                    </select>
                    {value.source === "text" ? (
                      <div>
                        <input
                          name={`text_${index}`}
                          value={value.text}
                          maxLength={300}
                          onChange={(e) => setValue(index, { source: "text", text: e.target.value })}
                          placeholder="e.g. 15% off December weddings"
                          aria-invalid={errors[`text_${index}`] ? true : undefined}
                          className={inputClass}
                        />
                        {errors[`text_${index}`] && <p className="mt-1 font-sans text-xs text-red-600">{errors[`text_${index}`]}</p>}
                      </div>
                    ) : (
                      <span className="font-sans text-xs text-[color:var(--ink-muted)]">Uses each customer&rsquo;s name (or &ldquo;there&rdquo; if unknown).</span>
                    )}
                  </div>
                );
              })}
            </fieldset>
          )}

          <div className="rounded-2xl bg-[#e7ddd3] p-4">
            <p className="mb-2 font-sans text-xs font-medium uppercase tracking-[0.15em] text-[#54463a]">Preview</p>
            <div className="max-w-md rounded-xl rounded-tl-none bg-white p-3 font-sans text-sm text-[#111b21] shadow-sm">
              {template.headerImage && <div className="mb-2 flex h-28 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-500">Header image</div>}
              {template.headerText && <p className="mb-1 font-semibold">{template.headerText}</p>}
              <p className="whitespace-pre-line">{previewBody(template, values)}</p>
              {template.footerText && <p className="mt-1 text-xs text-gray-500">{template.footerText}</p>}
              {template.buttons.length > 0 && (
                <div className="mt-2 flex flex-col divide-y border-t text-center text-[#027eb5]">
                  {template.buttons.map((b) => (
                    <span key={b} className="py-1.5">
                      {b}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--border-soft)] p-4 sm:flex-row sm:items-center">
        <p className="flex-1 font-sans text-sm text-[color:var(--ink)]">
          Goes to <strong>{subscribed}</strong> subscribed customer{subscribed === 1 ? "" : "s"} · estimated cost <strong>{formatCost(cost)}</strong>
          <span className="block text-xs text-[color:var(--ink-muted)]">You only pay for messages that are delivered.</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending || !template || !canTest}
            onClick={() => run("test")}
            title={canTest ? "Sends the offer to the team number(s) in WHATSAPP_ALERT_TO" : "Add your number to WHATSAPP_ALERT_TO to send tests"}
            className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--purple)] px-4 py-2.5 font-sans text-sm font-medium text-[color:var(--purple)] hover:bg-[color:var(--purple-soft)] disabled:opacity-50"
          >
            <FlaskConical size={15} /> {busy === "test" ? "Sending test…" : "Send me a test"}
          </button>
          <button
            type="button"
            disabled={pending || !template || subscribed === 0}
            onClick={() => run("send")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-5 py-2.5 font-sans text-sm font-medium text-white hover:bg-[#1ebe57] disabled:opacity-50",
            )}
          >
            <Send size={15} /> {busy === "send" ? "Sending… keep this page open" : `Send to ${subscribed}`}
          </button>
        </div>
      </div>
    </form>
  );
}

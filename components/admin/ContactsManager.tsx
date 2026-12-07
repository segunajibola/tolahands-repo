"use client";

import { useMemo, useState, useTransition } from "react";
import { Search, Trash2, UserPlus } from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { TextField } from "@/components/ui/FormField";
import { addContact, deleteContact, setContactSubscribed, type OffersResult } from "@/lib/actions/offers";
import { cn } from "@/lib/utils";
import type { MarketingContactRow } from "@/types/database";

const dateShort = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** 2348128530694 → 0812 853 0694 (Nigerian numbers); others shown as +digits. */
function displayPhone(intl: string) {
  if (intl.startsWith("234") && intl.length === 13) {
    const local = `0${intl.slice(3)}`;
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  return `+${intl}`;
}

function AddContactForm() {
  const notify = useToast();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(formData: FormData, form: HTMLFormElement) {
    startTransition(async () => {
      try {
        const result = await addContact(formData);
        setErrors(result.fieldErrors ?? {});
        notify(result);
        if (result.ok) form.reset();
      } catch {
        notify({ ok: false, message: "Something went wrong. Please try again." });
      }
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(new FormData(e.currentTarget), e.currentTarget);
      }}
      className="flex flex-col gap-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="name" label="Name (optional)" maxLength={100} placeholder="e.g. Ada Okafor" error={errors.name} />
        <TextField id="phone" label="WhatsApp number" type="tel" required placeholder="e.g. 08128530694" error={errors.phone} />
      </div>
      <label className="flex items-start gap-3 font-sans text-sm text-[color:var(--ink)]">
        <input name="consent" type="checkbox" required className="mt-0.5 h-4 w-4 shrink-0 accent-[color:var(--purple)]" />
        <span>
          This customer agreed to receive offers from TolaHands Events on WhatsApp.
          {errors.consent && <span className="block text-xs text-red-600">{errors.consent}</span>}
        </span>
      </label>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-1.5 self-start rounded-full bg-[color:var(--purple)] px-5 py-2.5 font-sans text-sm font-medium text-white hover:bg-[color:var(--purple-deep)] disabled:opacity-60"
      >
        <UserPlus size={15} /> {pending ? "Adding…" : "Add contact"}
      </button>
    </form>
  );
}

export function ContactsManager({ contacts }: { contacts: MarketingContactRow[] }) {
  const notify = useToast();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<"subscribed" | "unsubscribed">("subscribed");

  const subscribed = contacts.filter((c) => !c.opted_out_at).length;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "").replace(/^0/, "");
    return contacts.filter((c) => {
      if (show === "subscribed" ? c.opted_out_at : !c.opted_out_at) return false;
      if (!q) return true;
      return (c.name ?? "").toLowerCase().includes(q) || (digits.length >= 3 && c.phone.includes(digits));
    });
  }, [contacts, query, show]);

  function run(action: () => Promise<OffersResult>) {
    startTransition(async () => {
      try {
        notify(await action());
      } catch {
        notify({ ok: false, message: "Something went wrong. Please refresh and try again." });
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5">
        <h2 className="font-serif text-xl text-[color:var(--purple-deep)]">Add a past customer</h2>
        <p className="mt-1 mb-4 font-sans text-sm text-[color:var(--ink-muted)]">
          Customers who tick &ldquo;Send me offers&rdquo; on the booking form are added automatically. Add earlier customers here, but only with
          their permission: messaging people who didn&rsquo;t agree gets numbers blocked by WhatsApp.
        </p>
        <AddContactForm />
      </section>

      <section className="rounded-2xl border border-[color:var(--border-soft)] bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex gap-2">
            {(["subscribed", "unsubscribed"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setShow(value)}
                aria-pressed={show === value}
                className={cn(
                  "rounded-full border px-4 py-2 font-sans text-sm capitalize",
                  show === value ? "border-[color:var(--purple)] bg-[color:var(--purple)] text-white" : "border-[color:var(--border-soft)] text-[color:var(--ink)]",
                )}
              >
                {value} ({value === "subscribed" ? subscribed : contacts.length - subscribed})
              </button>
            ))}
          </div>
          <label className="relative sm:ml-auto sm:w-64">
            <span className="sr-only">Search contacts</span>
            <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-[color:var(--ink-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or number"
              className="w-full rounded-full border border-[color:var(--border-soft)] py-2 pr-4 pl-9 font-sans text-sm outline-none focus:border-[color:var(--purple)]"
            />
          </label>
        </div>

        {visible.length === 0 ? (
          <p className="py-8 text-center font-sans text-sm text-[color:var(--ink-muted)]">
            {query ? "No contacts match your search." : show === "subscribed" ? "Nobody on the offers list yet." : "Nobody has unsubscribed."}
          </p>
        ) : (
          <ul className={cn("mt-3 divide-y divide-[color:var(--border-soft)]", pending && "opacity-70")}>
            {visible.map((contact) => (
              <li key={contact.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-sans text-sm font-medium text-[color:var(--ink)]">{contact.name || "No name"}</p>
                  <p className="font-sans text-xs text-[color:var(--ink-muted)]">
                    {displayPhone(contact.phone)} · {contact.source === "booking" ? "From booking form" : "Added by admin"} · {dateShort.format(new Date(contact.created_at))}
                    {contact.opted_out_at && ` · Unsubscribed ${dateShort.format(new Date(contact.opted_out_at))}`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(() => setContactSubscribed(contact.id, Boolean(contact.opted_out_at)))}
                  className="rounded-full border border-[color:var(--border-soft)] px-3 py-1.5 font-sans text-xs text-[color:var(--ink)] hover:border-[color:var(--purple)]"
                >
                  {contact.opted_out_at ? "Re-subscribe" : "Unsubscribe"}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  aria-label={`Delete ${contact.name || displayPhone(contact.phone)}`}
                  onClick={() => {
                    if (window.confirm(`Delete ${contact.name || displayPhone(contact.phone)} from the list?`)) run(() => deleteContact(contact.id));
                  }}
                  className="rounded-full p-2 text-red-700 hover:bg-red-50"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

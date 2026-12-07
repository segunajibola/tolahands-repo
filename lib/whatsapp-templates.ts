/**
 * WhatsApp helpers that are safe in the browser and on the server:
 * reading an approved template's structure, building the send parameters,
 * and cost estimates. The API calls themselves live in lib/whatsapp.ts.
 */

// ---------------------------------------------------------------- Pricing (estimates)

/** Meta's per-delivered-message rates for Nigeria (USD). Check Meta's rate card occasionally. */
export const WHATSAPP_RATES_USD = { marketing: 0.0516, utility: 0.0067 } as const;
/** Used only to show naira estimates in the admin. */
export const NAIRA_PER_USD = 1550;

export function estimateCost(messages: number, category: keyof typeof WHATSAPP_RATES_USD = "marketing") {
  const usd = messages * WHATSAPP_RATES_USD[category];
  return { usd, ngn: Math.round(usd * NAIRA_PER_USD) };
}

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function formatCost({ usd, ngn }: { usd: number; ngn: number }) {
  return `${naira.format(ngn)} (${dollars.format(usd)})`;
}

// ---------------------------------------------------------------- Templates

export type WaTemplateComponent = {
  type: "HEADER" | "BODY" | "FOOTER" | "BUTTONS";
  format?: "TEXT" | "IMAGE" | "VIDEO" | "DOCUMENT" | "LOCATION";
  text?: string;
  buttons?: { type: string; text?: string; url?: string }[];
};

export type WaTemplate = {
  id?: string;
  name: string;
  language: string;
  status: string;
  category: string;
  parameter_format?: "POSITIONAL" | "NAMED";
  components: WaTemplateComponent[];
};

export type TemplateInfo = {
  key: string;
  name: string;
  language: string;
  bodyText: string;
  footerText: string;
  buttons: string[];
  /** Variable names in the body, in order of first appearance ("1", "2" or "first_name"…). */
  variables: string[];
  named: boolean;
  headerImage: boolean;
  headerText: string;
  /** Why this template can't be sent from the admin, if it can't. */
  unsupported: string | null;
};

const VARIABLE = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;
const HAS_VARIABLE = /\{\{\s*[A-Za-z0-9_]+\s*\}\}/;

function variablesIn(text: string) {
  const seen: string[] = [];
  for (const match of text.matchAll(VARIABLE)) if (!seen.includes(match[1])) seen.push(match[1]);
  return seen;
}

export function templateKey(name: string, language: string) {
  return `${name}::${language}`;
}

export function analyseTemplate(template: WaTemplate): TemplateInfo {
  const find = (type: WaTemplateComponent["type"]) => template.components.find((c) => c.type === type);
  const header = find("HEADER");
  const body = find("BODY");
  const footer = find("FOOTER");
  const buttons = find("BUTTONS")?.buttons ?? [];
  const bodyText = body?.text ?? "";
  const variables = variablesIn(bodyText);
  const named = template.parameter_format === "NAMED" || variables.some((v) => !/^\d+$/.test(v));

  let unsupported: string | null = null;
  if (header?.format && !["TEXT", "IMAGE"].includes(header.format)) unsupported = `Its header is a ${header.format.toLowerCase()}; only text or image headers are supported here.`;
  else if (header?.format === "TEXT" && variablesIn(header.text ?? "").length) unsupported = "Its header contains a variable; use a fixed header text instead.";
  else if (buttons.some((b) => b.type === "URL" && HAS_VARIABLE.test(b.url ?? ""))) unsupported = "One of its buttons has a variable link; use a fixed link instead.";
  else if (buttons.some((b) => !["URL", "QUICK_REPLY", "PHONE_NUMBER"].includes(b.type))) unsupported = "It has a button type that isn't supported here.";

  return {
    key: templateKey(template.name, template.language),
    name: template.name,
    language: template.language,
    bodyText,
    footerText: footer?.text ?? "",
    buttons: buttons.map((b) => b.text ?? b.type),
    variables,
    named,
    headerImage: header?.format === "IMAGE",
    headerText: header?.format === "TEXT" ? (header.text ?? "") : "",
    unsupported,
  };
}

/** How each body variable is filled: the customer's first name, or the same text for everyone. */
export type VariableValue = { source: "first_name" } | { source: "text"; text: string };

/** Template parameter text can't contain new lines, tabs or more than four spaces in a row. */
export function paramText(value: string | null | undefined, max = 900) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  return text || "-";
}

export function firstName(name: string | null | undefined) {
  const first = String(name ?? "").trim().split(/\s+/)[0];
  return first && first.length <= 40 ? first : "there";
}

export type SendComponent = {
  type: "header" | "body";
  parameters: ({ type: "text"; text: string; parameter_name?: string } | { type: "image"; image: { link: string } })[];
};

export function buildComponents(info: TemplateInfo, values: VariableValue[], customerName: string | null, headerImageUrl?: string): SendComponent[] {
  const components: SendComponent[] = [];
  if (info.headerImage && headerImageUrl) components.push({ type: "header", parameters: [{ type: "image", image: { link: headerImageUrl } }] });
  if (info.variables.length) {
    components.push({
      type: "body",
      parameters: info.variables.map((name, index) => {
        const value = values[index];
        const text = !value || value.source === "first_name" ? firstName(customerName) : paramText(value.text);
        return info.named ? { type: "text" as const, text, parameter_name: name } : { type: "text" as const, text };
      }),
    });
  }
  return components;
}

/** The message as the customer will see it (for the admin preview). */
export function previewBody(info: TemplateInfo, values: VariableValue[], sampleName = "Ada") {
  return info.bodyText.replace(VARIABLE, (_, name: string) => {
    const value = values[info.variables.indexOf(name)];
    if (!value || value.source === "first_name") return sampleName;
    return value.text.trim() || `{{${name}}}`;
  });
}

// ---------------------------------------------------------------- Manual follow-up messages

export const FOLLOWUP_KEYS = { thankYou: "followup.thank_you", anniversary: "followup.anniversary" } as const;

export const DEFAULT_FOLLOWUPS = {
  thankYou:
    "Hello {name}, thank you so much for choosing TolaHands Events for your {event}. It was a joy to bring your vision to life! If you have a minute, we'd love a short review: {review_link}",
  anniversary:
    "Hello {name}, it's been {years} since your {event} on {date}, and we still remember how beautiful it was. Happy anniversary from all of us at TolaHands Events! Planning another celebration? We'd love to make it special again.",
};

export const FOLLOWUP_PLACEHOLDERS = ["{name}", "{event}", "{date}", "{years}", "{review_link}"];

export function fillFollowup(
  template: string,
  values: { name: string; event: string; date: string; years?: number; reviewLink: string },
) {
  const years = values.years ?? 0;
  return template
    .replaceAll("{name}", firstName(values.name))
    .replaceAll("{event}", values.event.toLowerCase())
    .replaceAll("{date}", values.date)
    .replaceAll("{years}", years === 1 ? "a year" : `${years} years`)
    .replaceAll("{review_link}", values.reviewLink);
}

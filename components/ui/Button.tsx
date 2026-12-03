import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "solid" | "outline" | "outline-light" | "ghost";

const variantClasses: Record<Variant, string> = {
  solid:
    "bg-[color:var(--purple)] text-white hover:bg-[color:var(--purple-deep)]",
  outline:
    "border border-[color:var(--purple)] text-[color:var(--purple)] hover:bg-[color:var(--purple)] hover:text-white",
  "outline-light":
    "border border-white/70 text-white hover:bg-white hover:text-[color:var(--purple-deep)]",
  ghost: "text-[color:var(--purple)] hover:bg-[color:var(--purple-soft)]",
};

type BaseProps = {
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
};

type ButtonAsLink = BaseProps & {
  href: string;
  onClick?: never;
  type?: never;
  disabled?: never;
  /** Open in a new tab (external links such as WhatsApp). */
  external?: boolean;
};

type ButtonAsButton = BaseProps & {
  href?: never;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  external?: never;
};

export function Button(props: ButtonAsLink | ButtonAsButton) {
  const { children, variant = "solid", className } = props;
  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded-full px-7 py-3 font-sans text-sm font-medium tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-60",
    variantClasses[variant],
    className,
  );

  if ("href" in props && props.href) {
    // In-site pages use client-side navigation; tel:, mailto: and external links use a plain <a>.
    if (props.href.startsWith("/") && !props.external) {
      return (
        <Link href={props.href} className={classes}>
          {children}
        </Link>
      );
    }
    return (
      <a
        href={props.href}
        className={classes}
        {...(props.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      type={"type" in props ? props.type ?? "button" : "button"}
      onClick={"onClick" in props ? props.onClick : undefined}
      disabled={"disabled" in props ? props.disabled : undefined}
      className={classes}
    >
      {children}
    </button>
  );
}

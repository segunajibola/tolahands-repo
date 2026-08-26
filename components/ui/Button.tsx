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
};

type ButtonAsButton = BaseProps & {
  href?: never;
  onClick?: () => void;
  type?: "button" | "submit";
};

export function Button(props: ButtonAsLink | ButtonAsButton) {
  const { children, variant = "solid", className } = props;
  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded-full px-7 py-3 font-sans text-sm font-medium tracking-wide transition-colors",
    variantClasses[variant],
    className,
  );

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={"type" in props ? props.type ?? "button" : "button"}
      onClick={"onClick" in props ? props.onClick : undefined}
      className={classes}
    >
      {children}
    </button>
  );
}

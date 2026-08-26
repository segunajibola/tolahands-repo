import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70svh] flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="font-sans text-xs font-medium uppercase tracking-[0.3em] text-[color:var(--purple)]">
        404
      </span>
      <h1 className="font-serif text-4xl text-[color:var(--purple-deep)] sm:text-5xl">
        Page not found
      </h1>
      <p className="max-w-md font-sans text-[color:var(--ink-muted)]">
        The page you&rsquo;re looking for doesn&rsquo;t exist. Let&rsquo;s get you back to planning something beautiful.
      </p>
      <Button href="/" className="mt-2">
        Back to Home
      </Button>
    </div>
  );
}

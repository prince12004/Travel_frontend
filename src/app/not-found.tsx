import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center bg-surface px-4 py-16 text-center">
      <div>
        <Compass className="mx-auto size-12 text-brand" strokeWidth={1.5} aria-hidden />
        <p className="mt-4 text-sm font-semibold text-brand">404</p>
        <h1 className="mt-1 font-display text-4xl font-semibold">This page has wandered off</h1>
        <p className="mx-auto mt-3 max-w-md text-ink-muted">The link may be old or mistyped. Let&apos;s get you back on route.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="inline-flex h-11 items-center rounded-md bg-accent px-5 text-sm font-semibold text-accent-ink hover:bg-accent-hover">Go to homepage</Link>
          <Link href="/holidays" className="inline-flex h-11 items-center rounded-md border border-brand px-5 text-sm font-semibold text-brand hover:bg-brand hover:text-on-dark">Browse holidays</Link>
        </div>
      </div>
    </main>
  );
}

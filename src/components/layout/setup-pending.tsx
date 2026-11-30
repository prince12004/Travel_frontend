import { Compass } from "lucide-react";
import Link from "next/link";

/** Shown instead of the public site until staff have entered the company details and taxes. */
export function SetupPending({ missing }: { missing: { site: boolean; pricing: boolean } }) {
  return (
    <main id="main" className="grid min-h-dvh place-items-center bg-surface p-6">
      <div className="max-w-md rounded-lg bg-canvas p-8 text-center shadow-card">
        <span className="mx-auto grid size-12 place-items-center rounded-md bg-brand text-on-dark"><Compass className="size-6" aria-hidden /></span>
        <h1 className="mt-5 font-display text-3xl font-semibold">This website is being set up</h1>
        <p className="mt-3 text-sm text-ink-muted">Please check back soon.</p>
        <div className="mt-6 border-t border-line pt-4 text-left text-xs text-ink-muted">
          <p className="font-semibold text-ink">For staff: still needed in the admin panel</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {!missing.site && <li>Settings → Company details</li>}
            {!missing.pricing && <li>Settings → Taxes and fees</li>}
          </ul>
          <Link href="/admin" className="mt-3 inline-block font-semibold text-brand hover:underline">Open the admin panel</Link>
        </div>
      </div>
    </main>
  );
}

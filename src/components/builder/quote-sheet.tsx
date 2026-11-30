"use client";

import type { Property, SiteSettings } from "@travel/types";
import Link from "next/link";
import { PrintButton } from "@/components/detail/print-button";
import { useHydrated } from "@/lib/hooks";
import { useBuilder } from "@/lib/stores";
import { formatInr } from "@/lib/utils";
import { useQuote } from "./use-quote";

export function QuoteSheet({ site, properties }: { site: SiteSettings; properties: Property[] }) {
  const hydrated = useHydrated();
  const draft = useBuilder((state) => state.draft);
  const { data } = useQuote(draft);
  if (!hydrated) return null;
  if (draft.stays.length === 0) {
    return <p className="py-16 text-center text-ink-muted">Your package is empty. <Link href="/custom-holiday-package" className="font-semibold text-brand hover:underline">Start building</Link></p>;
  }
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/custom-holiday-package" className="text-sm font-semibold text-brand hover:underline">← Back to the builder</Link>
        <PrintButton label="Download quote (PDF)" />
      </div>
      <article className="rounded-lg border border-line p-6 md:p-10 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
          <div>
            <p className="font-display text-xl font-semibold text-brand">{site.name} {site.suffix}</p>
            <h1 className="mt-3 font-display text-3xl font-semibold">Holiday quote</h1>
            <p className="mt-1 text-sm text-ink-muted">{draft.destinations.join(" · ")}</p>
          </div>
          <dl className="text-right text-sm">
            <div><dt className="inline text-ink-muted">Quote ID </dt><dd className="inline font-semibold">{draft.id.slice(0, 8).toUpperCase()}</dd></div>
            <div><dt className="inline text-ink-muted">Prepared </dt><dd className="inline">{new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</dd></div>
          </dl>
        </header>
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
          <div><dt className="text-ink-muted">Travel dates</dt><dd className="font-semibold">{draft.startDate} to {draft.endDate}</dd></div>
          <div><dt className="text-ink-muted">Travellers</dt><dd className="font-semibold">{draft.adults} adults, {draft.children} children</dd></div>
          <div><dt className="text-ink-muted">Pickup / drop</dt><dd className="font-semibold">{draft.pickup || "—"} / {draft.drop || draft.pickup || "—"}</dd></div>
        </dl>
        <h2 className="mt-8 font-display text-xl font-semibold">Stays</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {draft.stays.map((stay) => {
            const property = properties.find((item) => item.slug === stay.propertySlug);
            const room = property?.rooms.find((item) => item.id === stay.roomId);
            return <li key={stay.propertySlug}>{property?.name}, {property?.city}: {stay.rooms} × {room?.name}, {stay.nights} nights</li>;
          })}
        </ul>
        {data && (
          <table className="mt-8 w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted"><th className="py-2">Item</th><th className="py-2 text-right">Amount</th></tr></thead>
            <tbody>
              {data.breakdown.lines.map((line, index) => <tr key={line.label + index} className="border-b border-line"><td className="py-2">{line.label}{line.detail && <span className="block text-xs text-ink-muted">{line.detail}</span>}</td><td className="py-2 text-right tabular-nums">{line.kind === "discount" ? "−" : ""}{formatInr(line.amount)}</td></tr>)}
              <tr><td className="py-3 text-base font-bold">Total</td><td className="py-3 text-right text-base font-bold tabular-nums">{formatInr(data.breakdown.total)}</td></tr>
            </tbody>
          </table>
        )}
        <footer className="mt-10 border-t border-line pt-4 text-xs text-ink-muted">This quote is an estimate. Prices and availability are confirmed at booking. {[site.phone, site.email].filter(Boolean).join(" · ")}</footer>
      </article>
    </>
  );
}

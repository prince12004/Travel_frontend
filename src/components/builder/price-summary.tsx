"use client";

import type { CustomPackageDraft } from "@travel/types";
import { AlertTriangle, Loader2 } from "lucide-react";
import { formatInr } from "@/lib/utils";
import { useQuote } from "./use-quote";

export function PriceSummary({ draft, detailed = false }: { draft: CustomPackageDraft; detailed?: boolean }) {
  const { data, isFetching } = useQuote(draft);
  const breakdown = data?.breakdown;
  const charges = breakdown?.lines.filter((line) => line.kind === "charge") ?? [];
  const others = breakdown?.lines.filter((line) => line.kind !== "charge") ?? [];
  return (
    <div className="rounded-lg bg-canvas p-5 shadow-panel">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Live price</h2>
        {isFetching && <Loader2 className="size-4 animate-spin text-ink-muted" aria-label="Updating price" />}
      </div>
      {data && data.nights > 0 && <p className="mt-1 text-xs text-ink-muted">{data.nights} nights / {data.days} days · {draft.adults + draft.children} travellers</p>}
      {!breakdown || charges.length === 0 ? (
        <p className="mt-4 text-sm text-ink-muted">Choose a stay to see your price.</p>
      ) : (
        <dl className="mt-4 space-y-2 text-sm">
          {(detailed ? charges : charges.slice(0, 6)).map((line, index) => (
            <div key={line.label + index} className="flex justify-between gap-3"><dt className="min-w-0"><span className="block truncate">{line.label}</span>{line.detail && <span className="block text-xs text-ink-muted">{line.detail}</span>}</dt><dd className="shrink-0 tabular-nums">{formatInr(line.amount)}</dd></div>
          ))}
          <div className="flex justify-between border-t border-line pt-2 text-ink-muted"><dt>Subtotal</dt><dd className="tabular-nums">{formatInr(breakdown.subtotal)}</dd></div>
          {others.map((line) => <div key={line.label} className="flex justify-between gap-3 text-ink-muted"><dt>{line.label}</dt><dd className={line.kind === "discount" ? "tabular-nums text-brand" : "tabular-nums"}>{line.kind === "discount" ? "−" : ""}{formatInr(line.amount)}</dd></div>)}
          <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>Final total</dt><dd className="tabular-nums text-brand">{formatInr(breakdown.total)}</dd></div>
        </dl>
      )}
      {data?.warnings.length ? (
        <ul className="mt-4 space-y-1.5">{data.warnings.map((warning) => <li key={warning} className="flex gap-2 rounded-md bg-accent/15 px-3 py-2 text-xs text-accent-ink"><AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden />{warning}</li>)}</ul>
      ) : null}
      <p className="mt-4 text-xs text-ink-muted">Prices and availability are re-checked before you pay.</p>
    </div>
  );
}

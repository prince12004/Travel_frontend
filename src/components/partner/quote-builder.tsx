"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useState, type ReactNode } from "react";
import { TextBox } from "@/components/admin/editors";
import { inputClass } from "@/components/admin/fields";
import { money } from "@/components/admin/ui";
import { partnerApi } from "@/lib/partner-api";
import { cn } from "@/lib/utils";

export type Quote =
  | { kind: "package"; slug: string; date: string; adults: number; children: number }
  | { kind: "stay"; property: string; room: string; checkIn: string; checkOut: string; rooms: number; adults: number; children: number };

export interface Priced { title: string; subtitle: string; cost: number; commission: number; commissionPercent: number; sell: number; price: { lines: { label: string; amount: number; kind: string; detail?: string }[]; total: number } }

interface MarketItem { kind: "package" | "stay"; slug: string; title: string; subtitle: string; departures?: string[]; rooms?: { code: string; name: string; maxAdults: number; maxChildren: number }[] }

const addDays = (iso: string, days: number) => new Date(new Date(`${iso}T00:00:00Z`).getTime() + days * 86_400_000).toISOString().slice(0, 10);
const tomorrow = () => addDays(new Date().toISOString().slice(0, 10), 1);

export function blankQuote(kind: "package" | "stay", slug = ""): Quote {
  return kind === "package" ? { kind, slug, date: "", adults: 2, children: 0 } : { kind, property: slug, room: "", checkIn: tomorrow(), checkOut: addDays(tomorrow(), 2), rooms: 1, adults: 2, children: 0 };
}

export const quoteComplete = (quote: Quote) => (quote.kind === "package" ? !!quote.slug && !!quote.date : !!quote.property && !!quote.room && quote.checkOut > quote.checkIn);

/** Live price for a quote, priced by the server exactly as a booking would be. */
export function usePrice(quote: Quote | null, marginPc?: number) {
  const [debounced, setDebounced] = useState(quote);
  useEffect(() => { const timer = setTimeout(() => setDebounced(quote), 350); return () => clearTimeout(timer); }, [quote]);
  return useQuery({
    queryKey: ["agent-price", debounced, marginPc],
    queryFn: () => partnerApi<Priced>("/agent/price", { method: "POST", body: { quote: debounced, marginPc } }),
    enabled: !!debounced && quoteComplete(debounced),
    retry: false,
  });
}

function useCatalog(kind: "packages" | "stays") {
  return useQuery({ queryKey: ["marketplace", kind, ""], queryFn: () => partnerApi<MarketItem[]>(`/agent/marketplace?kind=${kind}`), staleTime: 60_000 });
}

/** A select with a properly associated label (wrapping a select would put every option into its accessible name). */
function SelectField({ label, value, onChange, disabled, className, children }: { label: string; value: string; onChange: (value: string) => void; disabled?: boolean; className?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={cn(inputClass, "h-10")} required disabled={disabled}>{children}</select>
    </div>
  );
}

/** Choose a package or stay, dates and guests. */
export function QuoteBuilder({ value, onChange }: { value: Quote; onChange: (quote: Quote) => void }) {
  const packages = useCatalog("packages");
  const stays = useCatalog("stays");
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-3">
      <div className="flex gap-2" role="radiogroup" aria-label="Item type">
        {(["package", "stay"] as const).map((kind) => (
          <button key={kind} type="button" role="radio" aria-checked={value.kind === kind} onClick={() => value.kind !== kind && onChange(blankQuote(kind))} className={cn("rounded-md border px-3 py-1.5 text-sm font-semibold", value.kind === kind ? "border-brand bg-brand-soft text-brand" : "border-line text-ink-muted")}>{kind === "package" ? "Holiday package" : "Hotel / villa / resort"}</button>
        ))}
      </div>
      {value.kind === "package" ? (() => {
        const selected = packages.data?.find((item) => item.slug === value.slug);
        return (
          <div className="grid gap-3 sm:grid-cols-4">
            <SelectField label="Package" className="sm:col-span-2" value={value.slug} onChange={(slug) => onChange({ ...value, slug, date: "" })}>
                <option value="">{packages.isLoading ? "Loading…" : "Choose a package"}</option>
                {packages.data?.map((item) => <option key={item.slug} value={item.slug}>{item.title} · {item.subtitle}</option>)}
            </SelectField>
            <SelectField label="Departure" className="sm:col-span-2" value={value.date} onChange={(date) => onChange({ ...value, date })} disabled={!selected}>
                <option value="">{selected ? "Choose a date" : "Choose a package first"}</option>
                {selected?.departures?.map((date) => <option key={date} value={date}>{new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</option>)}
            </SelectField>
            <TextBox label="Adults" type="number" min={1} max={12} value={value.adults} onChange={(adults) => onChange({ ...value, adults: Math.max(1, Number(adults) || 1) })} />
            <TextBox label="Children" type="number" min={0} max={8} value={value.children} onChange={(children) => onChange({ ...value, children: Math.max(0, Number(children) || 0) })} />
          </div>
        );
      })() : (() => {
        const selected = stays.data?.find((item) => item.slug === value.property);
        return (
          <div className="grid gap-3 sm:grid-cols-4">
            <SelectField label="Property" className="sm:col-span-2" value={value.property} onChange={(property) => onChange({ ...value, property, room: "" })}>
                <option value="">{stays.isLoading ? "Loading…" : "Choose a stay"}</option>
                {stays.data?.map((item) => <option key={item.slug} value={item.slug}>{item.title} · {item.subtitle}</option>)}
            </SelectField>
            <SelectField label="Room" className="sm:col-span-2" value={value.room} onChange={(room) => onChange({ ...value, room })} disabled={!selected}>
                <option value="">{selected ? "Choose a room" : "Choose a stay first"}</option>
                {selected?.rooms?.map((room) => <option key={room.code} value={room.code}>{room.name} (up to {room.maxAdults} adults)</option>)}
            </SelectField>
            <TextBox label="Check-in" type="date" min={today} value={value.checkIn} onChange={(checkIn) => onChange({ ...value, checkIn, checkOut: value.checkOut > checkIn ? value.checkOut : addDays(checkIn, 1) })} />
            <TextBox label="Check-out" type="date" min={addDays(value.checkIn, 1)} value={value.checkOut} onChange={(checkOut) => onChange({ ...value, checkOut })} />
            <TextBox label="Rooms" type="number" min={1} max={10} value={value.rooms} onChange={(rooms) => onChange({ ...value, rooms: Math.max(1, Number(rooms) || 1) })} />
            <TextBox label="Adults" type="number" min={1} max={40} value={value.adults} onChange={(adults) => onChange({ ...value, adults: Math.max(1, Number(adults) || 1) })} />
            <TextBox label="Children" type="number" min={0} max={20} value={value.children} onChange={(children) => onChange({ ...value, children: Math.max(0, Number(children) || 0) })} />
          </div>
        );
      })()}
    </div>
  );
}

/** Cost to the agent, their commission and the selling price at the chosen margin. */
export function PriceSummary({ quote, marginPc, showSell = true }: { quote: Quote; marginPc?: number; showSell?: boolean }) {
  const price = usePrice(quote, marginPc);
  if (!quoteComplete(quote)) return <p className="text-sm text-ink-muted">Choose the item and dates to see the price.</p>;
  if (price.error) return <p role="alert" className="text-sm font-medium text-danger">{price.error instanceof Error ? price.error.message : "Couldn't price this"}</p>;
  if (!price.data) return <p className="text-sm text-ink-muted">Pricing…</p>;
  return (
    <dl className="grid grid-cols-3 gap-2 rounded-md bg-surface p-3 text-sm">
      <div><dt className="text-xs text-ink-muted">You pay</dt><dd className="font-semibold tabular-nums">{money(price.data.cost)}</dd></div>
      <div><dt className="text-xs text-ink-muted">Your commission ({price.data.commissionPercent}%)</dt><dd className="font-semibold tabular-nums text-brand">{money(price.data.commission)}</dd></div>
      {showSell && <div><dt className="text-xs text-ink-muted">Customer price</dt><dd className="font-semibold tabular-nums">{money(price.data.sell)}</dd></div>}
    </dl>
  );
}

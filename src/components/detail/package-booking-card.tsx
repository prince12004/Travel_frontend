"use client";

import { packagePriceFor, pricePackage } from "@travel/pricing";
import type { HolidayPackage, PricingRules } from "@travel/types";
import { Download, Minus, Plus, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FavouriteButton } from "@/components/site/favourite-button";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { formatInr } from "@/lib/utils";

function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-1">
        <button type="button" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="grid size-8 place-items-center rounded-md border border-line text-brand disabled:opacity-30"><Minus className="size-3.5" /></button>
        <span className="w-7 text-center font-bold tabular-nums">{value}</span>
        <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="grid size-8 place-items-center rounded-md border border-line text-brand disabled:opacity-30"><Plus className="size-3.5" /></button>
      </div>
    </div>
  );
}

export function PackageBookingCard({ item, rules }: { item: HolidayPackage; rules: PricingRules }) {
  const [date, setDate] = useState(item.departures[0]);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const price = pricePackage(packagePriceFor(item, date), adults, children, rules);
  const bookHref = `/booking/package?${new URLSearchParams({ slug: item.slug, date, adults: String(adults), children: String(children) })}`;

  return (
    <div className="rounded-lg bg-canvas p-5 shadow-panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-ink-muted">Starting from</p>
          <p className="text-2xl font-bold tabular-nums">{formatInr(item.startingPrice)}<span className="ml-1 text-xs font-normal text-ink-muted">per person</span></p>
        </div>
        <FavouriteButton item={{ kind: "package", slug: item.slug, title: item.title, image: item.image, href: `/packages/${item.slug}` }} className="border border-line shadow-none" />
      </div>
      <label className="mt-4 block text-sm font-medium">
        Departure date
        <select value={date} onChange={(event) => setDate(event.target.value)} className="mt-1.5 h-11 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand">
          {item.departures.map((value) => <option key={value} value={value}>{formatDate(value, "EEE, d MMM yyyy")}</option>)}
        </select>
      </label>
      <div className="mt-3 divide-y divide-line border-y border-line">
        <Counter label="Adults" value={adults} min={1} max={12} onChange={setAdults} />
        <Counter label="Children (2–11)" value={children} min={0} max={8} onChange={setChildren} />
      </div>
      <dl className="mt-3 space-y-1.5 text-sm">
        {price.lines.map((line) => (
          <div key={line.label} className="flex justify-between gap-3"><dt className="text-ink-muted">{line.label}{line.detail && <span className="block text-xs">{line.detail}</span>}</dt><dd className="tabular-nums">{formatInr(line.amount)}</dd></div>
        ))}
        <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Estimated total</dt><dd className="tabular-nums text-brand">{formatInr(price.total)}</dd></div>
      </dl>
      <div className="mt-4 grid gap-2">
        <Button size="lg" asChild><Link href={bookHref}>Book Now</Link></Button>
        <Button variant="outline" asChild><a href="#enquire"><Send /> Send Enquiry</a></Button>
        <Button variant="ghost" size="sm" asChild><Link href={`/packages/${item.slug}/itinerary`}><Download /> Download itinerary (PDF)</Link></Button>
      </div>
    </div>
  );
}

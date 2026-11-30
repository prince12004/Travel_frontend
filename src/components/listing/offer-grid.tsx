"use client";

import type { Offer } from "@travel/types";
import { ArrowRight, Check, Copy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useExperience } from "@/components/layout/experience-provider";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const categories = ["All", "Flights", "Hotels", "Holidays", "Honeymoon"] as const;

export function OfferGrid({ offers }: { offers: Offer[] }) {
  const { notify } = useExperience();
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const [copied, setCopied] = useState<string | null>(null);
  const shown = category === "All" ? offers : offers.filter((offer) => offer.category === category);

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      notify(`Code ${code} copied`);
    } catch {
      notify(`Your code is ${code}`);
    }
  };

  return (
    <>
      <div role="group" aria-label="Filter offers" className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {categories.map((item) => (
          <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={cn("h-10 shrink-0 rounded-md border px-4 text-sm font-semibold transition-colors", category === item ? "border-brand bg-brand text-on-dark" : "border-line bg-canvas text-ink hover:border-brand hover:text-brand")}>{item}</button>
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((offer) => (
          <article key={offer.id} id={offer.slug} className="flex scroll-mt-28 flex-col overflow-hidden rounded-lg bg-canvas shadow-card">
            <div className="relative aspect-[16/9] bg-surface">
              <Image src={offer.image} alt="" fill sizes="(max-width: 768px) 100vw, 420px" className="object-cover" />
              <span className="absolute left-3 top-3 rounded-sm bg-canvas px-2 py-1 text-xs font-bold text-brand">{offer.badge}</span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h2 className="text-lg font-bold">{offer.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{offer.description}</p>
              {offer.code && (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-md border border-dashed border-brand bg-brand-soft px-3 py-2">
                  <span className="text-sm">Code <strong className="tracking-wider text-brand">{offer.code}</strong></span>
                  <button type="button" onClick={() => copy(offer.code!)} className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline">{copied === offer.code ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied === offer.code ? "Copied" : "Copy"}</button>
                </div>
              )}
              <details className="mt-3 text-xs text-ink-muted">
                <summary className="cursor-pointer font-semibold text-ink">Valid until {formatDate(offer.validUntil)} · Terms apply</summary>
                <ul className="mt-2 list-disc space-y-1 pl-4">{offer.terms.map((term) => <li key={term}>{term}</li>)}</ul>
              </details>
              <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4">
                <Price amount={offer.startingPrice} unit={offer.priceUnit} className="mt-4" />
                <Button variant="subtle" size="sm" asChild><Link href={offer.href}>Explore Now <ArrowRight /></Link></Button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

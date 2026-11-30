"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePartner } from "@/components/partner/shell";
import { ErrorState, PageHeader, SearchBox, Spinner, Tabs, Toolbar, money } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { partnerApi, qs } from "@/lib/partner-api";

interface Item {
  kind: "package" | "stay"; slug: string; path: string; title: string; subtitle: string; image?: string; unit: string;
  from: number; commissionPercent: number; commissionFrom: number; suggestedSell: number;
  departures?: string[];
}

export default function Marketplace() {
  const { me, approved } = usePartner();
  const [kind, setKind] = useState<"packages" | "stays">("packages");
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => { const timer = setTimeout(() => setQ(input.trim()), 300); return () => clearTimeout(timer); }, [input]);
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ["marketplace", kind, q], queryFn: () => partnerApi<Item[]>(`/agent/marketplace${qs({ kind, q })}`) });
  return (
    <>
      <PageHeader title="Marketplace" description={`Live prices. You earn the commission shown on confirmed bookings, plus your own margin (default ${me.profile.defaultMarginPc ?? 0}%) when you quote.`} />
      <Tabs value={kind} onChange={setKind} tabs={[{ value: "packages", label: "Holiday packages" }, { value: "stays", label: "Hotels, villas & resorts" }]} />
      <Toolbar><SearchBox value={input} onChange={setInput} placeholder={kind === "packages" ? "Search packages or destinations" : "Search stays or cities"} /></Toolbar>
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> : isLoading || !data ? <Spinner /> : !data.length ? <p className="rounded-lg bg-canvas p-10 text-center text-sm text-ink-muted shadow-card">Nothing matches your search.</p> : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((item) => (
            <li key={item.slug} className="flex flex-col overflow-hidden rounded-lg bg-canvas shadow-card">
              <div className="relative aspect-[16/9] bg-surface">{item.image && <Image src={item.image} alt="" fill sizes="(max-width: 640px) 100vw, 400px" className="object-cover" />}</div>
              <div className="flex flex-1 flex-col p-4">
                <p className="font-semibold">{item.title}</p>
                <p className="text-sm text-ink-muted">{item.subtitle}</p>
                <dl className="mt-3 grid grid-cols-3 gap-2 rounded-md bg-surface p-3 text-xs">
                  <div><dt className="text-ink-muted">Price from</dt><dd className="font-semibold tabular-nums">{money(item.from)}</dd><dd className="text-ink-muted">{item.unit}</dd></div>
                  <div><dt className="text-ink-muted">Your commission</dt><dd className="font-semibold tabular-nums text-brand">{item.commissionPercent}%</dd><dd className="text-ink-muted">≈ {money(item.commissionFrom)}</dd></div>
                  <div><dt className="text-ink-muted">Suggested sell</dt><dd className="font-semibold tabular-nums">{money(item.suggestedSell)}</dd><dd className="text-ink-muted">at your margin</dd></div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  {approved ? <>
                    <Button size="sm" asChild><Link href={`/agent/quotations/new?${item.kind}=${item.slug}`}>Quote</Link></Button>
                    <Button size="sm" variant="outline" asChild><Link href={`/agent/bookings/new?${item.kind}=${item.slug}`}>Book now</Link></Button>
                  </> : <p className="text-xs text-ink-muted">Quoting and booking open once your KYC is approved.</p>}
                  <Button size="sm" variant="ghost" asChild><Link href={item.path} target="_blank">View details ↗</Link></Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

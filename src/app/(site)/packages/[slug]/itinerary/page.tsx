import { Check, X } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/detail/print-button";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { api } from "@/lib/api";
import { siteSettings } from "@/lib/site";
import { formatInr } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await api.packages.list()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await api.packages.get((await params).slug);
  if (!item) return {};
  return pageMetadata({ title: `${item.title} itinerary`, description: `Day-by-day itinerary for ${item.title}.`, path: `/packages/${item.slug}/itinerary`, noindex: true });
}

/** Print-ready itinerary; the browser's "Save as PDF" produces the download. */
export default async function ItineraryPage({ params }: Props) {
  const item = await api.packages.get((await params).slug);
  if (!item) notFound();
  const site = await siteSettings();
  return (
    <div className="container-page max-w-4xl py-8 print:max-w-none print:py-0">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Breadcrumbs items={[{ label: "Holidays", href: "/holidays" }, { label: item.title, href: `/packages/${item.slug}` }, { label: "Itinerary" }]} />
        <PrintButton />
      </div>
      <article className="mt-6 rounded-lg border border-line p-6 md:p-10 print:mt-0 print:border-0 print:p-0">
        <header className="flex items-start justify-between gap-6 border-b border-line pb-6">
          <div>
            <p className="font-display text-xl font-semibold text-brand">{site.name} {site.suffix}</p>
            <h1 className="mt-3 font-display text-3xl font-semibold">{item.title}</h1>
            <p className="mt-1 text-sm text-ink-muted">{item.nights} nights / {item.days} days · From {formatInr(item.startingPrice)} per person</p>
          </div>
          <div className="relative hidden size-28 shrink-0 overflow-hidden rounded-md sm:block"><Image src={item.image} alt="" fill sizes="112px" className="object-cover" /></div>
        </header>
        <p className="mt-6 leading-relaxed">{item.overview}</p>
        <h2 className="mt-8 font-display text-2xl font-semibold">Day by day</h2>
        <ol className="mt-4 space-y-4">
          {item.itinerary.map((day, index) => (
            <li key={day.title + index} className="break-inside-avoid border-l-2 border-brand pl-4">
              <h3 className="font-bold">Day {index + 1}: {day.title}</h3>
              <p className="text-sm leading-relaxed">{day.details}</p>
              {day.meals && <p className="text-xs text-ink-muted">Meals: {day.meals}</p>}
            </li>
          ))}
        </ol>
        <div className="mt-8 grid gap-8 sm:grid-cols-2 print:grid-cols-2">
          <div className="break-inside-avoid"><h2 className="font-display text-xl font-semibold">Inclusions</h2><ul className="mt-3 space-y-1.5 text-sm">{item.inclusions.map((entry) => <li key={entry} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{entry}</li>)}</ul></div>
          <div className="break-inside-avoid"><h2 className="font-display text-xl font-semibold">Exclusions</h2><ul className="mt-3 space-y-1.5 text-sm">{item.exclusions.map((entry) => <li key={entry} className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />{entry}</li>)}</ul></div>
        </div>
        <footer className="mt-10 border-t border-line pt-4 text-xs text-ink-muted">
          {[site.phone, site.email].filter(Boolean).map((item) => `${item} · `)}Prices and availability are confirmed at booking. <Link href={`/packages/${item.slug}`} className="print:hidden">Back to package</Link>
        </footer>
      </article>
    </div>
  );
}

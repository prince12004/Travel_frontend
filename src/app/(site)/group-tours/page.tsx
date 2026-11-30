import { CalendarDays, Users } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LeadForm } from "@/components/site/lead-form";
import { contactFields, emailField, messageField } from "@/components/site/lead-fields";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { Price } from "@/components/ui/price";
import { SectionHeading } from "@/components/ui/section-heading";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Group Tours", description: "Fixed-date group departures with a tour leader, plus private group tours for families, friends, schools and companies.", path: "/group-tours" });

export default async function GroupToursPage() {
  // Packages in the package category with slug "group-tours" (Admin → Categories).
  const [packages, destinations] = await Promise.all([api.packages.list({ category: "group-tours" }), api.destinations.list()]);
  return (
    <>
      <PageHero title="Group Tours" subtitle="Join a fixed-date departure with a tour leader, or let us plan a private trip for your family, friends or company." placement="page.group-tours" crumbs={[{ label: "Holidays", href: "/holidays" }, { label: "Group Tours" }]} compact />
      <Section>
        <SectionHeading title="Upcoming group departures" description="Small groups, a tour leader throughout and most meals included." />
        {!packages.length && <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-ink-muted">No fixed departures are scheduled right now. Ask us below about a private group trip.</p>}
        <div className="space-y-5">
          {packages.map((item) => (
            <article key={item.id} className="grid overflow-hidden rounded-lg bg-canvas shadow-card md:grid-cols-[280px_1fr]">
              <div className="relative aspect-[16/10] md:aspect-auto"><Image src={item.image} alt="" fill sizes="(max-width: 768px) 100vw, 280px" className="object-cover" /></div>
              <div className="p-5 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-bold"><Link href={`/packages/${item.slug}`} className="hover:text-brand">{item.title}</Link></h3>
                    <p className="mt-1 text-sm text-ink-muted">{item.nights} nights / {item.days} days · {item.highlights.join(" · ")}</p>
                  </div>
                  <Price amount={item.startingPrice} unit="per person" />
                </div>
                <h4 className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-brand"><CalendarDays className="size-4" aria-hidden /> Next departures</h4>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {item.departures.slice(0, 5).map((date) => (
                    <li key={date}><Link href={`/booking/package?slug=${item.slug}&date=${date}`} className="inline-flex h-9 items-center rounded-md border border-line px-3 text-sm font-semibold hover:border-brand hover:text-brand">{formatDate(date, "EEE, d MMM")}</Link></li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </Section>
      <Section tone="surface" id="enquire">
        <div className="grid gap-10 lg:grid-cols-[5fr_7fr]">
          <div>
            <SectionHeading title="Plan a private group tour" description="For groups of 10 or more: family reunions, friends' trips, school tours, offsites and incentive travel." />
            <p className="flex items-center gap-2 text-sm text-ink-muted"><Users className="size-4 text-brand" aria-hidden /> Group rates, a dedicated coordinator and flexible payment schedules.</p>
          </div>
          <div className="rounded-lg bg-canvas p-6 shadow-card">
            <LeadForm type="group-tour" source="group-tours-page" schema="group" defaults={{ adults: 10, children: 0 }} fields={[...contactFields, emailField, { name: "organisation", label: "Organisation (optional)" }, { name: "destination", label: "Destination", type: "select", options: [...destinations.map((item) => item.name), "Not sure yet"], placeholder: "Choose a destination" }, { name: "travelDate", label: "Travel month", type: "month" }, { name: "adults", label: "Adults", type: "number", min: 10 }, { name: "children", label: "Children", type: "number", min: 0 }, messageField]} />
          </div>
        </div>
      </Section>
    </>
  );
}

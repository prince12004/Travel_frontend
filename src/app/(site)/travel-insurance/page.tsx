import { Check, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { LeadForm } from "@/components/site/lead-form";
import { contactFields, emailField, messageField } from "@/components/site/lead-fields";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Travel Insurance", description: "Travel insurance for medical emergencies, lost baggage, delays and trip cancellation, arranged through our insurance partners.", path: "/travel-insurance" });

export default async function InsurancePage() {
  const plans = await api.catalog.insurancePlans();
  return (
    <>
      <PageHero title="Travel Insurance" subtitle="Cover for medical emergencies, lost baggage, delays and cancellations, so a bad day doesn't ruin the trip." placement="page.insurance" crumbs={[{ label: "Travel Insurance" }]} compact />
      <Section>
        <SectionHeading title="Plan types" description="Policies are issued by our insurance partners. We'll compare options and send exact premiums for your trip." />
        <ul className="grid gap-5 md:grid-cols-3">
          {plans.map((plan) => (
            <li key={plan.id} className="flex flex-col rounded-lg border border-line p-6">
              <ShieldCheck className="size-7 text-brand" strokeWidth={1.5} aria-hidden />
              <h3 className="mt-3 text-xl font-bold">{plan.name}</h3>
              <p className="mt-1 text-sm text-ink-muted">{plan.summary}</p>
              <ul className="mt-4 flex-1 space-y-1.5 text-sm">{plan.covers.map((cover) => <li key={cover} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{cover}</li>)}</ul>
              <p className="mt-5 text-sm font-semibold text-brand">{plan.indicativePremium}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section tone="surface" id="enquire">
        <div className="grid gap-10 lg:grid-cols-[5fr_7fr]">
          <SectionHeading title="Get an insurance quote" description="Tell us where and when you're travelling and who's going. We'll reply with plans and premiums from our partners." />
          <div className="rounded-lg bg-canvas p-6 shadow-card">
            <LeadForm type="travel-insurance" source="insurance-page" schema="insurance" defaults={{ travellers: 1 }} fields={[...contactFields, emailField, { name: "destination", label: "Destination" }, { name: "startDate", label: "Start date", type: "date" }, { name: "endDate", label: "End date", type: "date" }, { name: "travellers", label: "Travellers", type: "number", min: 1 }, messageField]} submitLabel="Request a quote" />
          </div>
        </div>
      </Section>
    </>
  );
}

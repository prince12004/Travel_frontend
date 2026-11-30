import type { Metadata } from "next";
import { ForexForm } from "@/components/search/other-forms";
import { FaqList } from "@/components/site/faq-list";
import { LeadForm } from "@/components/site/lead-form";
import { contactFields, emailField } from "@/components/site/lead-fields";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { api } from "@/lib/api";
import { formatInr } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Forex", description: "Buy and sell foreign currency, load a forex card or send money abroad, with doorstep delivery in many cities.", path: "/forex" });

type Props = { searchParams: Promise<{ service?: string; currency?: string; amount?: string; city?: string }> };

export default async function ForexPage({ searchParams }: Props) {
  const query = await searchParams;
  const [rates, services, faqs] = await Promise.all([api.catalog.forexRates(), api.catalog.forexServices(), api.cms.faqs()]);
  const rate = rates.find((item) => item.code === query.currency);
  const amount = Math.min(Math.max(Number(query.amount) || 0, 0), 10_000_000);

  return (
    <>
      <PageHero title="Forex Services" subtitle="Currency notes, multi-currency forex cards and money transfers abroad, with doorstep delivery in many cities." placement="page.forex" crumbs={[{ label: "Forex" }]} compact>
        {rates.length > 0 && services.length > 0 && <div className="mt-8 rounded-lg bg-canvas p-4 text-ink shadow-panel md:p-6"><ForexForm rates={rates} services={services} /></div>}
      </PageHero>

      <Section id="forex-quote">
        <div className="grid gap-8 lg:grid-cols-[1fr_420px]">
          <div>
            {rate && amount > 0 && (
              <div className="mb-8 rounded-lg border border-brand bg-brand-soft p-5">
                <p className="text-sm text-brand">{query.service ?? "Buy Currency"} · {query.city}</p>
                <p className="mt-1 text-2xl font-bold">{amount.toLocaleString("en-IN")} {rate.code} ≈ {formatInr(rate.rate * amount)}</p>
                <p className="mt-1 text-xs text-ink-muted">At an indicative {formatInr(rate.rate)} per {rate.code}. Your final rate is locked when the order is confirmed.</p>
              </div>
            )}
            {rates.length > 0 ? (<>
            <SectionHeading title="Indicative exchange rates" description="Selling rate per unit of foreign currency." />
            <div className="overflow-hidden rounded-lg border border-line">
              <table className="w-full text-sm">
                <thead className="bg-surface text-left text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-4 py-3">Currency</th><th className="px-4 py-3 text-right">Rate (₹)</th></tr></thead>
                <tbody className="divide-y divide-line">{rates.map((item) => <tr key={item.code}><td className="px-4 py-3"><strong>{item.code}</strong> <span className="text-ink-muted">{item.name}</span></td><td className="px-4 py-3 text-right tabular-nums">{item.rate.toFixed(2)}</td></tr>)}</tbody>
              </table>
            </div>
            </>) : <SectionHeading title="Exchange rates on request" description="Tell us the currency and amount and we'll send you today's rate." />}
          </div>
          <div className="rounded-lg bg-canvas p-6 shadow-panel lg:self-start">
            <h2 className="font-display text-2xl font-semibold">Place a forex enquiry</h2>
            <LeadForm className="mt-4" columns={1} type="forex" source="forex-page" schema="forex" defaults={{ service: query.service ?? services[0] ?? "", currency: rate?.code ?? rates[0]?.code ?? "", amount: amount || 1000, city: query.city ?? "" }} fields={[...contactFields, emailField, services.length ? { name: "service", label: "Service", type: "select", options: services } : { name: "service", label: "Service (buy, sell, card, transfer)" }, rates.length ? { name: "currency", label: "Currency", type: "select", options: rates.map((item) => ({ label: `${item.code} · ${item.name}`, value: item.code })) } : { name: "currency", label: "Currency (e.g. USD)" }, { name: "amount", label: "Amount (foreign currency)", type: "number", min: 1 }, { name: "city", label: "Your city" }]} submitLabel="Request forex quote" />
          </div>
        </div>
      </Section>

      <Section tone="surface">
        <SectionHeading title="Forex questions" />
        <FaqList faqs={faqs.filter((faq) => faq.category === "Forex")} />
      </Section>
    </>
  );
}

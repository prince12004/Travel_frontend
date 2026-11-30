import { CheckCircle2, Clock, FileText, IndianRupee } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { VisaForm } from "@/components/search/other-forms";
import { FaqList } from "@/components/site/faq-list";
import { LeadForm } from "@/components/site/lead-form";
import { contactFields, emailField, messageField } from "@/components/site/lead-fields";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { api } from "@/lib/api";
import { formatInr, cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Visa Assistance", description: "Visa assistance for Indian passport holders: document checklists, processing times and help preparing your application.", path: "/visa" });

type Props = { searchParams: Promise<{ country?: string; type?: string; date?: string; applicants?: string }> };

export default async function VisaPage({ searchParams }: Props) {
  const query = await searchParams;
  const [countries, faqs] = await Promise.all([api.catalog.visaCountries(), api.cms.faqs()]);
  const selected = countries.find((item) => item.slug === query.country) ?? null;
  const applicants = Math.min(Math.max(Number(query.applicants) || 1, 1), 20);

  return (
    <>
      <PageHero title="Visa Assistance" subtitle="Clear checklists, honest timelines and a specialist who reviews your documents before you apply." placement="page.visa" crumbs={[{ label: "Visa" }]} compact>
        {countries.length > 0 && <div className="mt-8 rounded-lg bg-canvas p-4 text-ink shadow-panel md:p-6"><VisaForm countries={countries} /></div>}
      </PageHero>

      <Section id="visa-details">
        {selected ? (
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <div>
              <SectionHeading title={`${selected.country} visa`} description={`${query.type && selected.types.includes(query.type) ? query.type : selected.types[0]} · ${applicants} applicant${applicants > 1 ? "s" : ""}`} />
              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="flex gap-3 rounded-lg bg-surface p-4"><Clock className="size-5 text-brand" aria-hidden /><div><dt className="text-xs text-ink-muted">Typical processing</dt><dd className="font-semibold">{selected.processing}</dd></div></div>
                <div className="flex gap-3 rounded-lg bg-surface p-4"><IndianRupee className="size-5 text-brand" aria-hidden /><div><dt className="text-xs text-ink-muted">Indicative fee incl. service</dt><dd className="font-semibold">{formatInr(selected.fee * applicants)}</dd></div></div>
              </dl>
              <h3 className="mt-8 flex items-center gap-2 text-lg font-bold"><FileText className="size-5 text-brand" aria-hidden /> Documents usually required</h3>
              <ul className="mt-3 space-y-2">{selected.documents.map((doc) => <li key={doc} className="flex gap-2 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{doc}</li>)}</ul>
              <p className="mt-5 text-xs text-ink-muted">Guidance only. Embassies change requirements, and visa decisions are theirs alone. We confirm the current checklist when you apply.</p>
            </div>
            <div className="rounded-lg bg-canvas p-6 shadow-panel">
              <h3 className="font-display text-xl font-semibold">Apply with an expert</h3>
              <LeadForm className="mt-4" columns={1} type="visa" source="visa-page" topic={`${selected.country} visa`} schema="visa" defaults={{ country: selected.country, visaType: query.type ?? selected.types[0], travelDate: query.date ?? "", applicants }} fields={[...contactFields, emailField, { name: "country", label: "Country" }, { name: "visaType", label: "Visa type", type: "select", options: selected.types }, { name: "travelDate", label: "Travel date", type: "date" }, { name: "applicants", label: "Applicants", type: "number", min: 1 }]} submitLabel="Request visa help" />
            </div>
          </div>
        ) : countries.length > 0 && (
          <>
            <SectionHeading title="Choose a country" description="See documents, processing times and fees for popular destinations." />
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {countries.map((country) => (
                <li key={country.slug}>
                  <Link href={`/visa?country=${country.slug}#visa-details`} className="block rounded-lg border border-line p-4 transition-colors hover:border-brand">
                    <span className="block font-bold">{country.country}</span>
                    <span className="mt-1 block text-xs text-ink-muted">{country.processing} · from {formatInr(country.fee)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section tone="surface">
        <div className={cn("grid gap-10", !selected && "lg:grid-cols-2")}>
          <div>
            <SectionHeading title="Visa questions" />
            <FaqList faqs={faqs.filter((faq) => faq.category === "Visa")} />
          </div>
          {!selected && (
            <div className="rounded-lg bg-canvas p-6 shadow-card">
              <h2 className="font-display text-2xl font-semibold">Not sure which visa you need?</h2>
              <LeadForm className="mt-4" type="visa" source="visa-page" schema="visa" defaults={{ applicants: 1 }} fields={[...contactFields, emailField, countries.length ? { name: "country", label: "Destination country", type: "select", options: countries.map((item) => item.country), placeholder: "Choose a country" } : { name: "country", label: "Destination country" }, { name: "visaType", label: "Purpose", type: "select", options: ["Tourist", "Business", "Family visit", "Study", "Not sure"], placeholder: "Choose a purpose" }, { name: "travelDate", label: "Travel date", type: "date" }, { name: "applicants", label: "Applicants", type: "number", min: 1 }, messageField]} />
            </div>
          )}
        </div>
      </Section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/site/faq-list";
import { JsonLd } from "@/components/site/json-ld";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "FAQs", description: "Answers about bookings, payments, cancellations, visas and forex.", path: "/faqs" });

export default async function FaqsPage() {
  const faqs = await api.cms.faqs();
  const groups = [...new Set(faqs.map((faq) => faq.category ?? "General"))];
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) }} />
      <PageHero title="Frequently Asked Questions" subtitle="Quick answers to common questions. Can't find yours? Contact us." crumbs={[{ label: "FAQs" }]} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
          <nav aria-label="FAQ topics" className="lg:sticky lg:top-24 lg:self-start">
            <ul className="flex flex-wrap gap-2 lg:flex-col">{groups.map((group) => <li key={group}><a href={`#${group.toLowerCase()}`} className="inline-block rounded-md px-3 py-2 text-sm font-semibold text-ink-muted hover:bg-brand-soft hover:text-brand">{group}</a></li>)}</ul>
          </nav>
          <div className="space-y-10">
            {groups.map((group) => (
              <section key={group} id={group.toLowerCase()} className="scroll-mt-24">
                <h2 className="mb-4 font-display text-2xl font-semibold">{group}</h2>
                <FaqList faqs={faqs.filter((faq) => (faq.category ?? "General") === group)} />
              </section>
            ))}
            <p className="text-sm text-ink-muted">Still need help? <Link href="/contact-us" className="font-semibold text-brand hover:underline">Contact our team</Link>.</p>
          </div>
        </div>
      </Section>
    </>
  );
}

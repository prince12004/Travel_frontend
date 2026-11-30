import { Clock, Mail, MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";
import { LeadForm } from "@/components/site/lead-form";
import { contactFields, emailField } from "@/components/site/lead-fields";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { api } from "@/lib/api";
import { siteSettings } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Contact Us", description: "Call, email or send us a message. Our travel experts reply within one working day.", path: "/contact-us" });

const topics = ["Holiday package", "Flights", "Hotels and stays", "Visa", "Forex", "Travel insurance", "Existing booking", "Partner with us", "Other"];

export default async function ContactPage() {
  const site = await siteSettings();
  return (
    <>
      <PageHero title="Contact Us" subtitle="Call, email or send us a message. A travel expert replies within one working day." crumbs={[{ label: "Contact Us" }]} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[380px_1fr]">
          <div className="space-y-6">
            <ul className="divide-y divide-line rounded-lg border border-line">
              {site.phone && <li className="flex gap-3 p-5"><Phone className="size-5 text-brand" aria-hidden /><div><p className="text-xs text-ink-muted">Call us</p><a href={site.phoneHref} className="font-semibold hover:text-brand">{site.phone}</a></div></li>}
              {site.email && <li className="flex gap-3 p-5"><Mail className="size-5 text-brand" aria-hidden /><div><p className="text-xs text-ink-muted">Email</p><a href={`mailto:${site.email}`} className="break-all font-semibold hover:text-brand">{site.email}</a></div></li>}
              {site.address && <li className="flex gap-3 p-5"><MapPin className="size-5 text-brand" aria-hidden /><div><p className="text-xs text-ink-muted">Office</p><p className="font-semibold">{site.address}</p></div></li>}
              {site.hours && <li className="flex gap-3 p-5"><Clock className="size-5 text-brand" aria-hidden /><div><p className="text-xs text-ink-muted">Hours</p><p className="font-semibold">{site.hours}</p></div></li>}
            </ul>
          </div>
          <div className="rounded-lg bg-canvas p-6 shadow-panel md:p-8">
            <h2 className="font-display text-2xl font-semibold">Send us a message</h2>
            <LeadForm className="mt-5" type="general" source="contact-page" schema="general" fields={[...contactFields, emailField, { name: "topic", label: "Topic", type: "select", options: topics, placeholder: "Choose a topic" }, { name: "message", label: "Your message", type: "textarea", full: true }]} submitLabel="Send message" />
          </div>
        </div>
      </Section>
    </>
  );
}

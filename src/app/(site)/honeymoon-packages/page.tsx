import { Gift, Heart, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PackageExplorer } from "@/components/listing/package-explorer";
import { LeadForm } from "@/components/site/lead-form";
import { contactFields, emailField, messageField } from "@/components/site/lead-fields";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Honeymoon Packages", description: "Honeymoon packages to the Maldives, Bali, Santorini, Kashmir and Andaman, with private transfers and special touches.", path: "/honeymoon-packages" });

const perks = [
  { icon: Heart, title: "Private transfers", text: "No shared coaches on your honeymoon." },
  { icon: Sparkles, title: "Upgrades where available", text: "We ask every hotel for a room upgrade." },
  { icon: Gift, title: "A special dinner", text: "A candlelit dinner on every honeymoon package." },
];

export default async function HoneymoonPage() {
  // Packages in the package category with slug "honeymoon" (Admin → Categories).
  const [packages, destinations, categoryTree] = await Promise.all([api.packages.list({ category: "honeymoon" }), api.destinations.list(), api.catalog.categories("package")]);
  const options = destinations.filter((item) => packages.some((pkg) => pkg.destinationSlugs.includes(item.slug)));
  return (
    <>
      <PageHero title="Honeymoon Packages" subtitle="Island villas, cliffside towns and hill stations, planned for two." placement="page.honeymoon" crumbs={[{ label: "Holidays", href: "/holidays" }, { label: "Honeymoon Packages" }]} compact />
      <Section>
        <ul className="mb-12 grid gap-4 sm:grid-cols-3">
          {perks.map((perk) => (
            <li key={perk.title} className="flex gap-3 rounded-lg border border-line p-5">
              <perk.icon className="size-6 shrink-0 text-brand" strokeWidth={1.5} aria-hidden />
              <div><h2 className="font-bold">{perk.title}</h2><p className="mt-1 text-sm text-ink-muted">{perk.text}</p></div>
            </li>
          ))}
        </ul>
        <Suspense><PackageExplorer packages={packages} destinations={options} categoryTree={categoryTree} locked={{ category: "honeymoon" }} /></Suspense>
      </Section>
      <Section tone="surface" id="enquire">
        <div className="grid gap-10 lg:grid-cols-[5fr_7fr]">
          <SectionHeading title="Plan your honeymoon with an expert" description="Tell us your dates and the kind of trip you have in mind. We'll send a few ideas to choose from." />
          <div className="rounded-lg bg-canvas p-6 shadow-card">
            <LeadForm type="holiday-package" topic="Honeymoon" source="honeymoon-page" schema="holiday" defaults={{ adults: 2, children: 0 }} fields={[...contactFields, emailField, { name: "destination", label: "Destination", type: "select", options: [...options.map((item) => item.name), "Not sure yet"], placeholder: "Choose a destination" }, { name: "travelDate", label: "Travel month", type: "month" }, { name: "adults", label: "Adults", type: "number", min: 1 }, { name: "children", label: "Children", type: "number", min: 0 }, messageField]} />
          </div>
        </div>
      </Section>
    </>
  );
}

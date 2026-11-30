import type { Region } from "@travel/types";
import type { Metadata } from "next";
import Link from "next/link";
import { DestinationTile } from "@/components/site/destination-tile";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({ title: "Destinations", description: "Travel guides and holiday ideas for destinations across India and around the world.", path: "/destinations" });

const tabs: { label: string; value?: Region }[] = [{ label: "All destinations" }, { label: "International", value: "International" }, { label: "India", value: "Domestic" }];

export default async function DestinationsPage({ searchParams }: { searchParams: Promise<{ region?: string }> }) {
  const { region } = await searchParams;
  const active = tabs.find((tab) => tab.value === region) ?? tabs[0];
  const destinations = await api.destinations.list(active.value ? { region: active.value } : {});
  return (
    <>
      <PageHero title="Explore Destinations" subtitle="When to go, what to see and how long to stay, with holiday packages for each destination." placement="page.destinations" crumbs={[{ label: "Destinations" }]} compact />
      <Section>
        <nav aria-label="Filter by region" className="mb-8 flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <Link key={tab.label} href={tab.value ? `/destinations?region=${tab.value}` : "/destinations"} aria-current={tab === active ? "page" : undefined} className={cn("inline-flex h-10 items-center rounded-md border px-4 text-sm font-semibold transition-colors", tab === active ? "border-brand bg-brand text-on-dark" : "border-line text-ink hover:border-brand hover:text-brand")}>
              {tab.label}
            </Link>
          ))}
        </nav>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {destinations.map((destination) => <DestinationTile key={destination.slug} destination={destination} />)}
        </div>
      </Section>
    </>
  );
}

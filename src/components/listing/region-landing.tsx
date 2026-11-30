import type { Region } from "@travel/types";
import { Suspense } from "react";
import { DestinationTile } from "@/components/site/destination-tile";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { api } from "@/lib/api";
import { CustomPackageCta } from "./custom-cta";
import { PackageExplorer } from "./package-explorer";

export async function RegionLanding({ region, title, subtitle, placement, groupKey }: { region: Region; title: string; subtitle: string; placement: string; groupKey?: string }) {
  const [allDestinations, packages, group, categoryTree] = await Promise.all([api.destinations.list({ region }), api.packages.list({ region }), groupKey ? api.cms.collectionRegion(groupKey) : null, api.catalog.categories("package")]);
  const destinations = group ? allDestinations.filter((item) => group.slugs.includes(item.slug)) : allDestinations;
  const scopedPackages = group ? packages.filter((item) => item.destinationSlugs.some((slug) => group.slugs.includes(slug))) : packages;
  const base = region === "International" ? "/international-holidays" : "/domestic-holidays";
  return (
    <>
      <PageHero title={group ? group.title : title} subtitle={subtitle} placement={placement} crumbs={group ? [{ label: title, href: base }, { label: group.title }] : [{ label: title }]} compact />
      <Section>
        <SectionHeading title="Choose a destination" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {destinations.map((destination) => <DestinationTile key={destination.slug} destination={destination} href={`${base}/${destination.slug}`} />)}
        </div>
      </Section>
      <Section tone="surface">
        <SectionHeading title={`${group ? group.title : title} packages`} />
        <Suspense>
          <PackageExplorer packages={scopedPackages} destinations={destinations} categoryTree={categoryTree} />
        </Suspense>
        <div className="mt-12"><CustomPackageCta /></div>
      </Section>
    </>
  );
}

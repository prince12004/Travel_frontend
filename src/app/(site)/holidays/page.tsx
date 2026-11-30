import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomPackageCta } from "@/components/listing/custom-cta";
import { PackageExplorer } from "@/components/listing/package-explorer";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Holiday Packages", description: "International and India holiday packages with stays, transfers and sightseeing included. Filter by type, budget and duration.", path: "/holidays" });

export default async function HolidaysPage() {
  const [packages, destinations, categoryTree] = await Promise.all([api.packages.list(), api.destinations.list(), api.catalog.categories("package")]);
  return (
    <>
      <PageHero title="Holiday Packages" subtitle="Hand-planned itineraries with stays, transfers and sightseeing in one price. Every package can be tailored to you." placement="page.holidays" crumbs={[{ label: "Holidays" }]} compact />
      <Section>
        <Suspense>
          <PackageExplorer packages={packages} destinations={destinations} categoryTree={categoryTree} />
        </Suspense>
        <div className="mt-12"><CustomPackageCta /></div>
      </Section>
    </>
  );
}

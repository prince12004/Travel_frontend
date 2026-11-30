import type { Destination } from "@travel/types";
import { CalendarDays, Clock } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import type { Crumb } from "@/components/site/breadcrumbs";
import { api } from "@/lib/api";
import { CustomPackageCta } from "./custom-cta";
import { PackageExplorer } from "./package-explorer";

/** Packages for one destination. Shared by /holidays/[slug] and the region routes. */
export async function DestinationHolidays({ destination, crumbs }: { destination: Destination; crumbs: Crumb[] }) {
  const [packages, categoryTree] = await Promise.all([api.packages.list({ destination: destination.slug }), api.catalog.categories("package")]);
  return (
    <>
      <PageHero
        title={`${destination.name} Holiday Packages`}
        subtitle={destination.description}
        image={destination.image}
        crumbs={crumbs}
        compact
        eyebrow={
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-on-dark/90">
            <li className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden /> Best time: {destination.bestTime}</li>
            <li className="flex items-center gap-1.5"><Clock className="size-4" aria-hidden /> Ideal trip: {destination.idealDuration}</li>
          </ul>
        }
      >
        <Link href={`/destinations/${destination.slug}`} className="mt-5 inline-block text-sm font-semibold text-accent hover:underline">Read the {destination.name} travel guide →</Link>
      </PageHero>
      <Section>
        <Suspense>
          <PackageExplorer packages={packages} destinations={[]} categoryTree={categoryTree} locked={{ destination: destination.slug }} />
        </Suspense>
        <div className="mt-12"><CustomPackageCta /></div>
      </Section>
    </>
  );
}

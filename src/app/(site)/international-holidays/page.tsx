import type { Metadata } from "next";
import { RegionLanding } from "@/components/listing/region-landing";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "International Holidays", description: "International holiday packages to Dubai, the Maldives, Thailand, Bali, Europe and more, with stays, transfers and sightseeing.", path: "/international-holidays" });

export default async function InternationalHolidaysPage({ searchParams }: { searchParams: Promise<{ region?: string }> }) {
  const { region } = await searchParams;
  return <RegionLanding region="International" title="International Holidays" subtitle="From a long weekend in Dubai to a fortnight across Europe, planned around how you like to travel." placement="page.holidays" groupKey={region} />;
}

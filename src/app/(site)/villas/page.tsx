import type { Metadata } from "next";
import { readStaySearch, StayListing, stayCopy } from "@/components/stays/stay-listing";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: stayCopy.villa.title, description: stayCopy.villa.subtitle, path: "/villas" });

export default async function VillasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <StayListing type="villa" search={readStaySearch(await searchParams)} crumbs={[{ label: stayCopy.villa.title }]} />;
}

import type { Metadata } from "next";
import { readStaySearch, StayListing, stayCopy } from "@/components/stays/stay-listing";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: stayCopy.hotel.title, description: stayCopy.hotel.subtitle, path: "/hotels" });

export default async function HotelsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <StayListing type="hotel" search={readStaySearch(await searchParams)} crumbs={[{ label: stayCopy.hotel.title }]} />;
}

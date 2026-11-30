import type { Metadata } from "next";
import { readStaySearch, StayListing, stayCopy } from "@/components/stays/stay-listing";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: stayCopy.resort.title, description: stayCopy.resort.subtitle, path: "/resorts" });

export default async function ResortsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <StayListing type="resort" search={readStaySearch(await searchParams)} crumbs={[{ label: stayCopy.resort.title }]} />;
}

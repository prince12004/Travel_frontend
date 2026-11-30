import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DestinationHolidays } from "@/components/listing/destination-holidays";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await api.destinations.list({ region: "International" })).map(({ slug }) => ({ slug }));
}

// Same content as /holidays/[slug], so the canonical URL points there.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const destination = await api.destinations.get((await params).slug);
  if (!destination) return {};
  return pageMetadata({ title: `${destination.name} Holiday Packages`, description: `${destination.name} holiday packages: ${destination.tagline.toLowerCase()}.`, path: `/holidays/${destination.slug}`, image: destination.image });
}

export default async function Page({ params }: Props) {
  const destination = await api.destinations.get((await params).slug);
  if (!destination || destination.region !== "International") notFound();
  return <DestinationHolidays destination={destination} crumbs={[{ label: "International Holidays", href: "/international-holidays" }, { label: destination.name }]} />;
}

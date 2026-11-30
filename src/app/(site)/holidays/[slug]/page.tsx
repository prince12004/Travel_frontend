import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DestinationHolidays } from "@/components/listing/destination-holidays";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await api.destinations.list()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const destination = await api.destinations.get((await params).slug);
  if (!destination) return {};
  return pageMetadata({ title: `${destination.name} Holiday Packages`, description: `${destination.name} holiday packages: ${destination.tagline.toLowerCase()}. Best time ${destination.bestTime}.`, path: `/holidays/${destination.slug}`, image: destination.image });
}

export default async function DestinationHolidaysPage({ params }: Props) {
  const destination = await api.destinations.get((await params).slug);
  if (!destination) notFound();
  return <DestinationHolidays destination={destination} crumbs={[{ label: "Holidays", href: "/holidays" }, { label: destination.name }]} />;
}

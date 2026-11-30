import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PropertyDetail } from "@/components/stays/property-detail";
import { readStaySearch, StayListing, stayCopy } from "@/components/stays/stay-listing";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** The slug is either a resort (e.g. a property page) or a destination (a city listing such as /resorts/goa). */
async function resolve(slug: string) {
  const property = await api.properties.get(slug);
  if (property?.type === "resort") return { kind: "property" as const, property };
  const destination = await api.destinations.get(slug);
  return destination ? { kind: "destination" as const, destination } : null;
}


export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const match = await resolve(slug);
  if (!match) return {};
  if (match.kind === "property") {
    const { property } = match;
    return pageMetadata({ title: `${property.name}, ${property.city}`, description: property.description, path: `/resorts/${property.slug}`, image: property.images[0], seo: property.seo });
  }
  return pageMetadata({ title: `${stayCopy.resort.title} in ${match.destination.name}`, description: `${stayCopy.resort.title} in ${match.destination.name}. ${stayCopy.resort.subtitle}`, path: `/resorts/${match.destination.slug}` });
}

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const match = await resolve(slug);
  if (!match) notFound();
  const search = readStaySearch(query);
  if (match.kind === "property") return <PropertyDetail property={match.property} search={search} />;
  return <StayListing type="resort" search={search} destination={match.destination} crumbs={[{ label: stayCopy.resort.title, href: "/resorts" }, { label: match.destination.name }]} />;
}

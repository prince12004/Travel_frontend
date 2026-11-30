import type { PropertyType } from "@travel/types";
import { Suspense } from "react";
import { HotelForm, type StaySearch } from "@/components/search/other-forms";
import type { Crumb } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { api } from "@/lib/api";
import { StayExplorer } from "./stay-explorer";

export const stayCopy: Record<PropertyType, { title: string; subtitle: string; placement: string }> = {
  hotel: { title: "Hotels", subtitle: "City hotels, heritage havelis and mountain lodges, with breakfast and flexible cancellation on many rooms.", placement: "page.hotels" },
  villa: { title: "Villas", subtitle: "Private homes with pools, gardens and housekeeping, ideal for families and friends travelling together.", placement: "page.villas" },
  resort: { title: "Resorts", subtitle: "Beach, wellness, hill and heritage resorts where the stay is the holiday.", placement: "page.resorts" },
};

export async function StayListing({ type, search, destination, crumbs }: { type: PropertyType; search: StaySearch; destination?: { slug: string; name: string }; crumbs: Crumb[] }) {
  const [properties, destinations, categoryTree] = await Promise.all([api.properties.list({ type, destination: destination?.slug ?? search.destination }), api.destinations.list(), api.catalog.categories("stay")]);
  const copy = stayCopy[type];
  const place = destination ?? destinations.find((item) => item.slug === search.destination);
  return (
    <>
      <PageHero title={place ? `${copy.title} in ${place.name}` : copy.title} subtitle={copy.subtitle} placement={copy.placement} crumbs={crumbs} compact />
      <div className="container-page relative z-10 -mt-8 md:-mt-10">
        <div className="rounded-lg bg-canvas p-4 shadow-panel md:p-6">
          <HotelForm destinations={destinations.map(({ slug, name }) => ({ slug, name }))} basePath={`/${type}s`} initial={{ ...search, destination: place?.slug ?? search.destination }} />
        </div>
      </div>
      <Section>
        <Suspense><StayExplorer properties={properties} type={type} categoryTree={categoryTree} /></Suspense>
      </Section>
    </>
  );
}

export function readStaySearch(params: Record<string, string | string[] | undefined>): StaySearch {
  const one = (key: string) => (Array.isArray(params[key]) ? params[key]![0] : (params[key] as string | undefined));
  const iso = (value?: string) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined);
  const num = (value: string | undefined, min: number, max: number) => {
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : undefined;
  };
  return { destination: one("destination"), checkIn: iso(one("checkIn")), checkOut: iso(one("checkOut")), rooms: num(one("rooms"), 1, 4), adults: num(one("adults"), 1, 16), children: num(one("children"), 0, 10) };
}

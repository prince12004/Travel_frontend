import type { Property } from "@travel/types";
import { BedDouble, MapPin, Users, Waves } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Price } from "@/components/ui/price";
import { FavouriteButton } from "./favourite-button";
import { Rating, Stars } from "./rating";

export const propertyHref = (property: Pick<Property, "type" | "slug">) => `/${property.type}s/${property.slug}`;
export const fromPrice = (property: Property) => Math.min(...property.rooms.map((room) => room.pricePerNight));

/** `query` carries the search dates and guests through to the property page. */
export function PropertyCard({ property, query }: { property: Property; query?: string }) {
  const href = `${propertyHref(property)}${query ? `?${query}` : ""}`;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg bg-canvas shadow-card sm:flex-row">
      <div className="relative aspect-[16/10] shrink-0 overflow-hidden bg-surface sm:aspect-auto sm:w-[42%]">
        <Image src={property.images[0]} alt="" fill sizes="(max-width: 640px) 100vw, 380px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
        <FavouriteButton className="absolute right-3 top-3 z-10" item={{ kind: "property", slug: property.slug, title: property.name, image: property.images[0], href: propertyHref(property) }} />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {property.starRating && <Stars count={property.starRating} />}
          {property.category && <span className="rounded-sm bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">{property.category}</span>}
          <Rating value={property.rating} count={property.reviewCount} className="text-xs" />
        </div>
        <h3 className="mt-2 text-lg font-bold leading-snug text-ink">
          <Link href={href} className="after:absolute after:inset-0 after:content-['']">{property.name}</Link>
        </h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-ink-muted"><MapPin className="size-3.5" aria-hidden /> {property.address}</p>
        {property.villa && (
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-ink">
            <li className="flex items-center gap-1"><BedDouble className="size-3.5 text-brand" aria-hidden /> {property.villa.bedrooms} bedrooms</li>
            <li className="flex items-center gap-1"><Users className="size-3.5 text-brand" aria-hidden /> Up to {property.villa.maxGuests} guests</li>
            {property.villa.privatePool && <li className="flex items-center gap-1"><Waves className="size-3.5 text-brand" aria-hidden /> Private pool</li>}
          </ul>
        )}
        <ul className="mb-4 mt-3 flex flex-1 flex-wrap content-start gap-1.5">
          {property.amenities.slice(0, 4).map((amenity) => <li key={amenity} className="rounded-sm border border-line px-2 py-0.5 text-xs text-ink-muted">{amenity}</li>)}
        </ul>
        <div className="flex items-end justify-between gap-3 border-t border-line pt-4">
          <Price amount={fromPrice(property)} unit="per night" />
          <span className="text-sm font-semibold text-brand">View rooms →</span>
        </div>
      </div>
    </article>
  );
}

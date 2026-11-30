import type { Property } from "@travel/types";
import { BedDouble, Check, Clock, MapPin, Maximize2, PawPrint, ShieldCheck, Users, Wifi } from "lucide-react";
import Image from "next/image";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { Gallery } from "@/components/site/gallery";
import { JsonLd, SeoSchema } from "@/components/site/json-ld";
import { MapEmbed } from "@/components/site/map-embed";
import { fromPrice, PropertyCard } from "@/components/site/property-card";
import { Rating, Stars } from "@/components/site/rating";
import { api } from "@/lib/api";
import { pricingRules } from "@/lib/site";
import { formatDate } from "@/lib/format";
import { absoluteUrl } from "@/lib/seo";
import { formatInr } from "@/lib/utils";
import { AvailabilityCalendar } from "./availability-calendar";
import { stayCopy } from "./stay-listing";
import { StayBookingCard } from "./stay-booking-card";
import type { StaySearch } from "@/components/search/other-forms";

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-line pt-8">
      <h2 className="font-display text-2xl font-semibold md:text-3xl">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export async function PropertyDetail({ property, search }: { property: Property; search: StaySearch }) {
  const [rules, nearby] = await Promise.all([pricingRules(), api.properties.list({ destination: property.destinationSlug })]);
  const others = nearby.filter((item) => item.slug !== property.slug).slice(0, 2);
  const copy = stayCopy[property.type];
  const base = `/${property.type}s`;

  return (
    <>
      <SeoSchema seo={property.seo} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": property.type === "resort" ? "Resort" : property.type === "villa" ? "LodgingBusiness" : "Hotel", name: property.name, description: property.description, image: property.images.map(absoluteUrl), address: { "@type": "PostalAddress", streetAddress: property.address, addressCountry: property.country }, geo: { "@type": "GeoCoordinates", latitude: property.coordinates.lat, longitude: property.coordinates.lng }, starRating: property.starRating ? { "@type": "Rating", ratingValue: property.starRating } : undefined, aggregateRating: { "@type": "AggregateRating", ratingValue: property.rating, reviewCount: property.reviewCount }, priceRange: `From ₹${fromPrice(property).toLocaleString("en-IN")} per night`, amenityFeature: property.amenities.map((name) => ({ "@type": "LocationFeatureSpecification", name, value: true })) }} />
      <div className="container-page pt-6 md:pt-8">
        <Breadcrumbs items={[{ label: copy.title, href: base }, { label: property.city, href: `${base}/${property.destinationSlug}` }, { label: property.name }]} />
        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-3">
            {property.starRating && <Stars count={property.starRating} />}
            {property.category && <span className="rounded-sm bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">{property.category}</span>}
            <Rating value={property.rating} count={property.reviewCount} />
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight md:text-[2.75rem]">{property.name}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-muted"><MapPin className="size-4 text-brand" aria-hidden /> {property.address}</p>
        </div>
        <div className="mt-6"><Gallery images={property.images} title={property.name} /></div>
      </div>

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-10">
          <section>
            <p className="text-lg leading-relaxed">{property.description}</p>
            {property.villa && (
              <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
                <li className="flex items-center gap-1.5"><BedDouble className="size-4 text-brand" aria-hidden /> {property.villa.bedrooms} bedrooms · {property.villa.bathrooms} bathrooms</li>
                <li className="flex items-center gap-1.5"><Users className="size-4 text-brand" aria-hidden /> Sleeps {property.villa.maxGuests}</li>
                <li className="flex items-center gap-1.5"><Check className="size-4 text-brand" aria-hidden /> {property.villa.privatePool ? "Private pool" : "No pool"}</li>
              </ul>
            )}
            <ul className="mt-6 grid gap-3 sm:grid-cols-3">{property.highlights.map((highlight) => <li key={highlight} className="rounded-md bg-brand-soft px-4 py-3 text-sm font-semibold text-brand">{highlight}</li>)}</ul>
          </section>

          <Block id="amenities" title="Amenities">
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{property.amenities.map((amenity) => <li key={amenity} className="flex items-center gap-2 text-sm"><Wifi className="size-4 shrink-0 text-brand" aria-hidden />{amenity}</li>)}</ul>
          </Block>

          <Block id="rooms" title={property.type === "villa" ? "Villa options" : "Rooms"}>
            <ul className="space-y-4">
              {property.rooms.map((room) => (
                <li key={room.id} className="grid overflow-hidden rounded-lg border border-line sm:grid-cols-[220px_1fr]">
                  <div className="relative aspect-[16/10] bg-surface sm:aspect-auto"><Image src={room.image} alt="" fill sizes="(max-width: 640px) 100vw, 220px" className="object-cover" /></div>
                  <div className="flex flex-col gap-3 p-5 sm:flex-row sm:justify-between">
                    <div>
                      <h3 className="text-lg font-bold">{room.name}</h3>
                      <p className="mt-1 text-sm text-ink-muted">{room.description}</p>
                      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
                        <li className="flex items-center gap-1"><Users className="size-3.5 text-brand" aria-hidden /> {room.maxAdults} adults{room.maxChildren ? ` + ${room.maxChildren} child` : ""}</li>
                        <li className="flex items-center gap-1"><BedDouble className="size-3.5 text-brand" aria-hidden /> {room.bed}</li>
                        <li className="flex items-center gap-1"><Maximize2 className="size-3.5 text-brand" aria-hidden /> {room.sizeSqFt.toLocaleString("en-IN")} sq ft</li>
                      </ul>
                      <ul className="mt-2 flex flex-wrap gap-1.5">{room.features.map((feature) => <li key={feature} className="rounded-sm border border-line px-2 py-0.5 text-xs text-ink-muted">{feature}</li>)}</ul>
                    </div>
                    <div className="shrink-0 sm:text-right">
                      <p className="text-xl font-bold tabular-nums">{formatInr(room.pricePerNight)}</p>
                      <p className="text-xs text-ink-muted">per night, before taxes</p>
                      <a href={`#book-${room.id}`} className="mt-2 inline-flex h-9 items-center rounded-md bg-brand px-4 text-sm font-semibold text-on-dark hover:bg-brand-hover">Select</a>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Block>

          <Block id="availability" title="Availability">
            <AvailabilityCalendar slug={property.slug} rooms={property.rooms} />
          </Block>

          <Block id="location" title="Location">
            <MapEmbed coordinates={property.coordinates} label={property.name} />
          </Block>

          <Block id="policies" title="Policies">
            <dl className="grid gap-4 sm:grid-cols-2">
              {[
                [Clock, "Check-in / check-out", `${property.policies.checkIn} · ${property.policies.checkOut}`],
                [ShieldCheck, "Cancellation", property.policies.cancellation],
                [Users, "Children", property.policies.children],
                [PawPrint, "Pets", property.policies.pets],
                [Check, "ID proof", property.policies.idProof],
              ].map(([Icon, label, value]) => {
                const I = Icon as typeof Clock;
                return <div key={label as string} className="flex gap-3 rounded-md border border-line p-4"><I className="size-5 shrink-0 text-brand" aria-hidden /><div><dt className="text-sm font-bold">{label as string}</dt><dd className="mt-0.5 text-sm text-ink-muted">{value as string}</dd></div></div>;
              })}
            </dl>
          </Block>

          <Block id="reviews" title="Guest reviews">
            <div className="mb-4"><Rating value={property.rating} count={property.reviewCount} /></div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {property.reviews.map((review) => (
                <li key={review.name + review.date} className="rounded-lg border border-line p-5">
                  <div className="flex items-center justify-between"><Rating value={review.rating} /><span className="text-xs text-ink-muted">{formatDate(review.date, "MMM yyyy")}</span></div>
                  <p className="mt-3 text-sm leading-relaxed">{review.text}</p>
                  <p className="mt-3 text-xs font-semibold text-ink-muted">{review.name}, {review.city}</p>
                </li>
              ))}
            </ul>
          </Block>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <StayBookingCard property={property} rules={rules} initial={search} />
        </aside>
      </div>

      {others.length > 0 && (
        <section className="bg-surface py-12 md:py-16">
          <div className="container-page">
            <h2 className="mb-6 font-display text-3xl font-semibold">More stays in {property.city}</h2>
            <div className="grid gap-5 xl:grid-cols-2">{others.map((item) => <PropertyCard key={item.slug} property={item} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}

import { CalendarDays, Check, Clock, Globe2 } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomPackageCta } from "@/components/listing/custom-cta";
import { Gallery } from "@/components/site/gallery";
import { JsonLd, SeoSchema } from "@/components/site/json-ld";
import { LeadForm } from "@/components/site/lead-form";
import { contactFields, emailField, messageField } from "@/components/site/lead-fields";
import { MapEmbed } from "@/components/site/map-embed";
import { PackageCard } from "@/components/site/package-card";
import { PageHero } from "@/components/site/page-hero";
import { PropertyCard } from "@/components/site/property-card";
import { Section } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { api } from "@/lib/api";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { formatInr } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await api.destinations.list()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const destination = await api.destinations.get((await params).slug);
  if (!destination) return {};
  return pageMetadata({ title: `${destination.name} Travel Guide & Holidays`, description: destination.description, path: `/destinations/${destination.slug}`, image: destination.image, seo: destination.seo });
}

export default async function DestinationPage({ params }: Props) {
  const destination = await api.destinations.get((await params).slug);
  if (!destination) notFound();
  const [packages, stays, posts] = await Promise.all([api.packages.list({ destination: destination.slug }), api.properties.list({ destination: destination.slug }), api.blogs.list()]);
  const stories = posts.filter((post) => post.relatedDestinationSlugs.includes(destination.slug)).slice(0, 3);
  const regionHref = destination.region === "International" ? "/international-holidays" : "/domestic-holidays";

  return (
    <>
      <SeoSchema seo={destination.seo} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "TouristDestination", name: destination.name, description: destination.description, image: absoluteUrl(destination.image), geo: { "@type": "GeoCoordinates", latitude: destination.coordinates.lat, longitude: destination.coordinates.lng }, url: absoluteUrl(`/destinations/${destination.slug}`) }} />
      <PageHero title={destination.name} subtitle={destination.tagline} image={destination.image} crumbs={[{ label: "Destinations", href: "/destinations" }, { label: destination.name }]}>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button asChild><Link href={`/holidays/${destination.slug}`}>View {destination.name} packages</Link></Button>
          <Button variant="outline" className="border-on-dark text-on-dark hover:bg-on-dark hover:text-brand" asChild><a href="#enquire">Plan with an expert</a></Button>
        </div>
      </PageHero>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
          <div>
            <SectionHeading title={`About ${destination.name}`} />
            <p className="text-lg leading-relaxed">{destination.description}</p>
            <h3 className="mt-8 font-bold">Don&apos;t miss</h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">{destination.highlights.map((highlight) => <li key={highlight} className="flex gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{highlight}</li>)}</ul>
            {destination.gallery.length > 1 && <div className="mt-10"><Gallery images={destination.gallery} title={destination.name} /></div>}
          </div>
          <aside className="space-y-4">
            <dl className="divide-y divide-line rounded-lg border border-line">
              <div className="flex gap-3 p-4"><CalendarDays className="size-5 text-brand" aria-hidden /><div><dt className="text-xs text-ink-muted">Best time to visit</dt><dd className="font-semibold">{destination.bestTime}</dd></div></div>
              <div className="flex gap-3 p-4"><Clock className="size-5 text-brand" aria-hidden /><div><dt className="text-xs text-ink-muted">Ideal trip length</dt><dd className="font-semibold">{destination.idealDuration}</dd></div></div>
              <div className="flex gap-3 p-4"><Globe2 className="size-5 text-brand" aria-hidden /><div><dt className="text-xs text-ink-muted">Country</dt><dd className="font-semibold">{destination.country}</dd></div></div>
              {destination.startingPrice > 0 && <div className="p-4"><dt className="text-xs text-ink-muted">Holidays from</dt><dd className="text-xl font-bold">{formatInr(destination.startingPrice)} <span className="text-xs font-normal text-ink-muted">per person</span></dd></div>}
            </dl>
            <MapEmbed coordinates={destination.coordinates} label={destination.name} zoom={0.6} />
          </aside>
        </div>
      </Section>

      <Section tone="surface">
        <SectionHeading title={`${destination.name} holiday packages`} action={<Link href={`${regionHref}/${destination.slug}`} className="text-sm font-semibold text-brand hover:underline">See all →</Link>} />
        {packages.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{packages.slice(0, 3).map((item) => <PackageCard key={item.id} item={item} layout={false} />)}</div>
        ) : (
          <CustomPackageCta />
        )}
      </Section>

      {stays.length > 0 && (
        <Section>
          <SectionHeading title={`Where to stay in ${destination.name}`} />
          <div className="grid gap-5 xl:grid-cols-2">{stays.map((property) => <PropertyCard key={property.slug} property={property} />)}</div>
        </Section>
      )}

      {stories.length > 0 && (
        <Section tone={stays.length ? "surface" : "canvas"}>
          <SectionHeading title="Read before you go" />
          <div className="grid gap-5 md:grid-cols-3">
            {stories.map((post) => (
              <Link key={post.slug} href={`/blogs/${post.slug}`} className="group block overflow-hidden rounded-lg bg-canvas shadow-card">
                <div className="relative aspect-[16/10]"><Image src={post.image} alt="" fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover transition-transform duration-700 group-hover:scale-105" /></div>
                <div className="p-5"><p className="text-xs font-semibold text-brand">{post.category}</p><h3 className="mt-1 font-bold group-hover:text-brand">{post.title}</h3></div>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <Section id="enquire" tone={stories.length && stays.length ? "canvas" : "surface"}>
        <div className="grid gap-10 lg:grid-cols-[5fr_7fr]">
          <SectionHeading title={`Plan your ${destination.name} trip`} description="Share your dates and who's travelling. A consultant will send a tailored plan." />
          <div className="rounded-lg bg-canvas p-6 shadow-card">
            <LeadForm type="holiday-package" topic={destination.name} source={`destination:${destination.slug}`} schema="holiday" defaults={{ destination: destination.name, adults: 2, children: 0 }} fields={[...contactFields, emailField, { name: "destination", label: "Destination" }, { name: "travelDate", label: "Travel month", type: "month" }, { name: "adults", label: "Adults", type: "number", min: 1 }, { name: "children", label: "Children", type: "number", min: 0 }, messageField]} />
          </div>
        </div>
      </Section>
    </>
  );
}

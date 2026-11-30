import { Bus, CalendarDays, Check, Clock, Hotel, MapPin, Utensils, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PackageBookingCard } from "@/components/detail/package-booking-card";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { FaqList } from "@/components/site/faq-list";
import { Gallery } from "@/components/site/gallery";
import { JsonLd, SeoSchema } from "@/components/site/json-ld";
import { LeadForm } from "@/components/site/lead-form";
import { contactFields, emailField, messageField } from "@/components/site/lead-fields";
import { PackageCard } from "@/components/site/package-card";
import { Rating } from "@/components/site/rating";
import { api } from "@/lib/api";
import { pricingRules } from "@/lib/site";
import { formatDate } from "@/lib/format";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await api.packages.list()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await api.packages.get((await params).slug);
  if (!item) return {};
  return pageMetadata({ title: `${item.title}, ${item.nights}N/${item.days}D`, description: `${item.description} ${item.highlights.join(", ")}. From ₹${item.startingPrice.toLocaleString("en-IN")} per person.`, path: `/packages/${item.slug}`, image: item.image, seo: item.seo });
}

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32 border-t border-line pt-8">
      <h2 className="font-display text-2xl font-semibold md:text-3xl">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

const sections = [
  ["overview", "Overview"], ["itinerary", "Itinerary"], ["stays", "Stays"], ["inclusions", "Inclusions"], ["dates", "Dates"], ["policy", "Policy"], ["faqs", "FAQs"], ["reviews", "Reviews"],
] as const;

export default async function PackagePage({ params }: Props) {
  const item = await api.packages.get((await params).slug);
  if (!item) notFound();
  const [rules, destinations, related, cancellation] = await Promise.all([
    pricingRules(),
    Promise.all(item.destinationSlugs.map((slug) => api.destinations.get(slug))),
    api.packages.list({ destinations: item.destinationSlugs }),
    api.cms.page("cancellation-policy"),
  ]);
  const primary = destinations.find(Boolean);
  const others = related.filter((pkg) => pkg.slug !== item.slug).slice(0, 3);
  const fallback = others.length ? others : (await api.packages.list({ region: item.region })).filter((pkg) => pkg.slug !== item.slug).slice(0, 3);

  return (
    <>
      <SeoSchema seo={item.seo} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "TouristTrip", name: item.title, description: item.overview, image: absoluteUrl(item.image), touristType: item.categories, itinerary: { "@type": "ItemList", itemListElement: item.itinerary.map((day, index) => ({ "@type": "ListItem", position: index + 1, name: day.title })) }, offers: { "@type": "Offer", price: item.startingPrice, priceCurrency: "INR", availability: "https://schema.org/InStock", url: absoluteUrl(`/packages/${item.slug}`) } }} />
      <div className="container-page pt-6 md:pt-8">
        <Breadcrumbs items={[{ label: "Holidays", href: "/holidays" }, ...(primary ? [{ label: primary.name, href: `/holidays/${primary.slug}` }] : []), { label: item.title }]} />
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight md:text-[2.75rem]">{item.title}</h1>
            <ul className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-ink-muted">
              <li className="flex items-center gap-1.5"><Clock className="size-4 text-brand" aria-hidden /> {item.nights} nights / {item.days} days</li>
              <li className="flex items-center gap-1.5"><MapPin className="size-4 text-brand" aria-hidden /> {item.stays.map((stay) => stay.city).join(" → ")}</li>
              {item.rating && <li><Rating value={item.rating} count={item.reviewCount} /></li>}
            </ul>
          </div>
        </div>
        <div className="mt-6"><Gallery images={item.gallery} title={item.title} /></div>
      </div>

      <nav aria-label="Package sections" className="sticky top-16 z-30 mt-8 border-y border-line bg-canvas/95 backdrop-blur xl:top-[72px]">
        <ul className="container-page no-scrollbar flex gap-1 overflow-x-auto">
          {sections.map(([id, label]) => <li key={id}><a href={`#${id}`} className="inline-flex h-12 items-center whitespace-nowrap px-3 text-sm font-semibold text-ink-muted hover:text-brand">{label}</a></li>)}
        </ul>
      </nav>

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-10">
          <section id="overview" className="scroll-mt-32">
            <p className="text-lg leading-relaxed">{item.overview}</p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {item.highlights.map((highlight) => <li key={highlight} className="flex items-center gap-2 rounded-md bg-brand-soft px-4 py-3 text-sm font-semibold text-brand"><Check className="size-4" aria-hidden /> {highlight}</li>)}
            </ul>
            {primary && (
              <p className="mt-6 text-sm text-ink-muted">
                Destination: <Link href={`/destinations/${primary.slug}`} className="font-semibold text-brand hover:underline">{primary.name}</Link> · best time {primary.bestTime}
              </p>
            )}
          </section>

          <Block id="itinerary" title="Day-wise itinerary">
            <ol className="relative space-y-6 border-l-2 border-brand-soft pl-6">
              {item.itinerary.map((day, index) => (
                <li key={day.title + index} className="relative">
                  <span className="absolute -left-[35px] grid size-6 place-items-center rounded-full bg-brand text-[11px] font-bold text-on-dark">{index + 1}</span>
                  <h3 className="font-bold">Day {index + 1}: {day.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">{day.details}</p>
                  {day.meals && <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-brand"><Utensils className="size-3.5" aria-hidden /> {day.meals}</p>}
                </li>
              ))}
            </ol>
          </Block>

          <Block id="stays" title="Accommodation, activities and transport">
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="bg-surface text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-4 py-3">City</th><th className="px-4 py-3">Nights</th><th className="px-4 py-3">Hotel</th></tr></thead>
                <tbody className="divide-y divide-line">{item.stays.map((stay) => <tr key={stay.city}><td className="px-4 py-3 font-semibold">{stay.city}</td><td className="px-4 py-3">{stay.nights}</td><td className="px-4 py-3 text-ink-muted"><Hotel className="mr-1.5 inline size-4 text-brand" aria-hidden />{stay.hotel}</td></tr>)}</tbody>
              </table>
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <div><h3 className="font-bold">Activities</h3><ul className="mt-2 space-y-1.5 text-sm">{item.activities.map((activity) => <li key={activity} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{activity}</li>)}</ul></div>
              <div><h3 className="font-bold">Transport</h3><p className="mt-2 flex gap-2 text-sm"><Bus className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{item.transport}</p></div>
            </div>
          </Block>

          <Block id="inclusions" title="Inclusions and exclusions">
            <div className="grid gap-6 sm:grid-cols-2">
              <ul className="space-y-2 text-sm">{item.inclusions.map((entry) => <li key={entry} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{entry}</li>)}</ul>
              <ul className="space-y-2 text-sm">{item.exclusions.map((entry) => <li key={entry} className="flex gap-2 text-ink-muted"><X className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />{entry}</li>)}</ul>
            </div>
          </Block>

          <Block id="dates" title="Available dates and pricing">
            <ul className="grid gap-2 sm:grid-cols-2">
              {item.departures.map((date) => (
                <li key={date} className="flex items-center justify-between gap-3 rounded-md border border-line px-4 py-3">
                  <span className="flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4 text-brand" aria-hidden />{formatDate(date, "EEE, d MMM yyyy")}</span>
                  <Link href={`/booking/package?slug=${item.slug}&date=${date}`} className="text-sm font-semibold text-brand hover:underline">Book</Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink-muted">Prices are per person on twin sharing. Children aged 2–11 are charged {Math.round(rules.childPackageFactor * 100)}% of the adult price.</p>
          </Block>

          <Block id="policy" title="Cancellation policy">
            <p className="text-sm leading-relaxed">{cancellation?.sections[0]?.paragraphs[0]}</p>
            <Link href="/cancellation-policy" className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">Read the full cancellation policy</Link>
          </Block>

          <Block id="faqs" title="Frequently asked questions"><FaqList faqs={item.faqs} /></Block>

          <Block id="reviews" title="Traveller reviews">
            <ul className="grid gap-4 sm:grid-cols-2">
              {item.reviews.map((review) => (
                <li key={review.name + review.date} className="rounded-lg border border-line p-5">
                  <div className="flex items-center justify-between"><Rating value={review.rating} /><span className="text-xs text-ink-muted">{formatDate(review.date, "MMM yyyy")}</span></div>
                  <p className="mt-3 text-sm leading-relaxed">{review.text}</p>
                  <p className="mt-3 text-xs font-semibold text-ink-muted">{review.name}, {review.city}</p>
                </li>
              ))}
            </ul>
          </Block>
        </div>

        <aside className="lg:sticky lg:top-36 lg:self-start">
          <PackageBookingCard item={item} rules={rules} />
        </aside>
      </div>

      <section id="enquire" className="scroll-mt-32 bg-surface py-12 md:py-16">
        <div className="container-page grid gap-10 lg:grid-cols-[5fr_7fr]">
          <div>
            <h2 className="font-display text-3xl font-semibold">Send an enquiry</h2>
            <p className="mt-3 text-ink-muted">Want different hotels, more nights or flights from your city? Tell us and we&apos;ll send a revised quote.</p>
          </div>
          <div className="rounded-lg bg-canvas p-6 shadow-card">
            <LeadForm type="holiday-package" topic={item.title} source={`package:${item.slug}`} schema="holiday" defaults={{ destination: item.destination, adults: 2, children: 0 }} fields={[...contactFields, emailField, { name: "destination", label: "Destination" }, { name: "travelDate", label: "Preferred travel date", type: "date" }, { name: "adults", label: "Adults", type: "number", min: 1 }, { name: "children", label: "Children", type: "number", min: 0 }, messageField]} />
          </div>
        </div>
      </section>

      {fallback.length > 0 && (
        <section className="py-12 md:py-16">
          <div className="container-page">
            <h2 className="mb-6 font-display text-3xl font-semibold">You may also like</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{fallback.map((pkg) => <PackageCard key={pkg.id} item={pkg} layout={false} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}

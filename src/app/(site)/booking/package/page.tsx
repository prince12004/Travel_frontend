import { packagePriceFor, pricePackage } from "@travel/pricing";
import type { Metadata } from "next";
import { BookingSteps, Unavailable } from "@/components/booking/booking-form";
import { SimpleBooking } from "@/components/booking/simple-booking";
import { api } from "@/lib/api";
import { pricingRules } from "@/lib/site";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Book your holiday" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function PackageBookingPage({ searchParams }: Props) {
  const query = await searchParams;
  const item = query.slug ? await api.packages.get(query.slug) : null;
  if (!item) return <Unavailable title="Choose a holiday first" back={{ href: "/holidays", label: "Browse holidays" }}>This booking link is incomplete.</Unavailable>;
  const date = query.date && item.departures.includes(query.date) ? query.date : null;
  if (!date) return <Unavailable title="That departure isn't available" back={{ href: `/packages/${item.slug}#dates`, label: "See available dates" }}>Pick one of the current departure dates.</Unavailable>;

  const adults = Math.min(Math.max(Number(query.adults) || 2, 1), 12);
  const children = Math.min(Math.max(Number(query.children) || 0, 0), 8);
  const price = pricePackage(packagePriceFor(item, date), adults, children, await pricingRules());

  return (
    <>
      <BookingSteps current={1} />
      <h1 className="mb-6 font-display text-3xl font-semibold">Review your holiday</h1>
      <SimpleBooking
        quote={{ kind: "package", slug: item.slug, date, adults, children }}
        title={item.title}
        subtitle={`${formatDate(date, "EEE, d MMM yyyy")} · ${item.nights}N/${item.days}D · ${adults} adult${adults > 1 ? "s" : ""}${children ? `, ${children} child${children > 1 ? "ren" : ""}` : ""}`}
        image={item.image}
        price={price}
        slots={[...Array(adults).fill("adult"), ...Array(children).fill("child")]}
      />
    </>
  );
}

import { nightsBetween, priceStay } from "@travel/pricing";
import type { Metadata } from "next";
import { BookingSteps, Unavailable } from "@/components/booking/booking-form";
import { SimpleBooking } from "@/components/booking/simple-booking";
import { api } from "@/lib/api";
import { pricingRules } from "@/lib/site";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Book your stay" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export default async function StayBookingPage({ searchParams }: Props) {
  const query = await searchParams;
  const property = query.property ? await api.properties.get(query.property) : null;
  const room = property?.rooms.find((item) => item.id === query.room);
  const checkIn = query.checkIn && ISO.test(query.checkIn) ? query.checkIn : "";
  const checkOut = query.checkOut && ISO.test(query.checkOut) ? query.checkOut : "";
  const rooms = Math.min(Math.max(Number(query.rooms) || 1, 1), 4);
  const adults = Math.min(Math.max(Number(query.adults) || 1, 1), 16);
  const children = Math.min(Math.max(Number(query.children) || 0, 0), 10);
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const today = new Date().toISOString().slice(0, 10);

  if (!property || !room) return <Unavailable title="Choose a stay first" back={{ href: "/hotels", label: "Browse stays" }}>This booking link is incomplete.</Unavailable>;
  const back = { href: `/${property.type}s/${property.slug}`, label: `Back to ${property.name}` };
  if (!nights || checkIn < today) return <Unavailable title="Check your dates" back={back}>Choose a check-in date from today onwards and a check-out after it.</Unavailable>;
  if (adults > room.maxAdults * rooms || adults + children > (room.maxAdults + room.maxChildren) * rooms) return <Unavailable title="Not enough room" back={back}>{rooms} × {room.name} can&apos;t fit {adults} adults and {children} children. Add a room or choose a larger one.</Unavailable>;

  // Check every night of the stay against current availability.
  const months = [...new Set(Array.from({ length: nights }, (_, index) => new Date(Date.parse(`${checkIn}T00:00:00Z`) + index * 86_400_000).toISOString().slice(0, 7)))];
  const availability = Object.assign({}, ...(await Promise.all(months.map((month) => api.properties.availability(property.slug, month))))) as Record<string, Record<string, number>>;
  const soldOut = Array.from({ length: nights }, (_, index) => new Date(Date.parse(`${checkIn}T00:00:00Z`) + index * 86_400_000).toISOString().slice(0, 10)).filter((date) => (availability[date]?.[room.id] ?? 0) < rooms);
  if (soldOut.length) return <Unavailable title="Not available on those dates" back={back}>{room.name} doesn&apos;t have {rooms} room{rooms > 1 ? "s" : ""} free on {soldOut.map((date) => formatDate(date, "d MMM")).join(", ")}. Try other dates.</Unavailable>;

  const price = priceStay(room, nights, rooms, await pricingRules(), checkIn);
  return (
    <>
      <BookingSteps current={1} />
      <h1 className="mb-6 font-display text-3xl font-semibold">Review your stay</h1>
      <SimpleBooking
        quote={{ kind: "stay", property: property.slug, room: room.id, checkIn, checkOut, rooms, adults, children }}
        title={property.name}
        subtitle={`${rooms} × ${room.name} · ${formatDate(checkIn, "d MMM")} – ${formatDate(checkOut, "d MMM yyyy")} · ${adults} adult${adults > 1 ? "s" : ""}${children ? `, ${children} child${children > 1 ? "ren" : ""}` : ""}`}
        image={property.images[0]}
        price={price}
        slots={["adult"]}
        leadOnly
      />
    </>
  );
}

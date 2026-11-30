import type { Metadata } from "next";
import Link from "next/link";
import { BookingHub } from "@/components/booking/booking-hub";

export const metadata: Metadata = { title: "Your bookings" };

export default function BookingIndexPage() {
  return (
    <>
      <h1 className="font-display text-3xl font-semibold">Bookings</h1>
      <p className="mb-8 mt-2 text-ink-muted">Pick up a booking you started, or begin a new one. Signed-in travellers can see every booking in <Link href="/my-account/bookings" className="font-semibold text-brand hover:underline">My Account</Link>.</p>
      <BookingHub />
    </>
  );
}

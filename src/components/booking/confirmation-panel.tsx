"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Loader2 } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/account/status-badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { formatInr } from "@/lib/utils";
import { BookingSteps, Unavailable } from "./booking-form";

export function ConfirmationPanel({ reference }: { reference: string }) {
  const session = useSession((state) => state.session);
  const { data: booking, isLoading } = useQuery({ queryKey: ["booking", reference], queryFn: () => api.bookings.get(reference) });
  if (isLoading) return <div className="flex items-center gap-2 py-16 text-ink-muted"><Loader2 className="size-5 animate-spin" /> Loading…</div>;
  if (!booking) return <Unavailable title="Booking not found" back={{ href: "/booking", label: "Your bookings" }}>We couldn&apos;t find booking {reference}.</Unavailable>;
  const confirmed = booking.status === "Confirmed";

  return (
    <>
      <BookingSteps current={3} />
      <div className="mx-auto max-w-2xl rounded-lg border border-line p-6 text-center md:p-10">
        {confirmed ? <CheckCircle2 className="mx-auto size-12 text-brand" aria-hidden /> : <Clock className="mx-auto size-12 text-accent" aria-hidden />}
        <h1 className="mt-4 font-display text-3xl font-semibold">{confirmed ? "You're booked!" : "Booking saved"}</h1>
        <p className="mt-2 text-ink-muted">{confirmed ? "Your vouchers are on their way by email." : "We'll hold your details. The booking is confirmed once payment is received and suppliers confirm."}</p>
        <dl className="mx-auto mt-6 grid max-w-md gap-3 rounded-md bg-surface p-4 text-left text-sm sm:grid-cols-2">
          <div><dt className="text-ink-muted">Reference</dt><dd className="font-bold tracking-wide">{booking.reference}</dd></div>
          <div><dt className="text-ink-muted">Status</dt><dd><StatusBadge status={booking.status} /></dd></div>
          <div className="sm:col-span-2"><dt className="text-ink-muted">Trip</dt><dd className="font-semibold">{booking.title}</dd></div>
          <div><dt className="text-ink-muted">Total</dt><dd className="font-bold tabular-nums">{formatInr(booking.price.total)}</dd></div>
          <div><dt className="text-ink-muted">Sent to</dt><dd className="truncate">{booking.contact.email}</dd></div>
        </dl>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {booking.status === "Pending Payment" && <Button asChild><Link href={`/booking/payment?ref=${booking.reference}`}>Go to payment</Link></Button>}
          {session && session.user.email === booking.contact.email.toLowerCase() ? (
            <Button variant="outline" asChild><Link href={`/my-account/bookings/${booking.reference}`}>View in My Account</Link></Button>
          ) : (
            <Button variant="outline" asChild><Link href={`/register?next=${encodeURIComponent(`/my-account/bookings/${booking.reference}`)}`}>Create an account to track it</Link></Button>
          )}
        </div>
      </div>
    </>
  );
}

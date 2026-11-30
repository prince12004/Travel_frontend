"use client";

import { useQuery } from "@tanstack/react-query";
import { Hotel, Palmtree, Plane, Wand2 } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/account/status-badge";
import { api } from "@/lib/api";
import { useHydrated } from "@/lib/hooks";
import { useRecentBookings } from "@/lib/stores";
import { formatInr } from "@/lib/utils";

const starts = [
  { href: "/flights", label: "Book flights", icon: Plane },
  { href: "/hotels", label: "Book a stay", icon: Hotel },
  { href: "/holidays", label: "Book a holiday", icon: Palmtree },
  { href: "/custom-holiday-package", label: "Build your own", icon: Wand2 },
];

export function BookingHub() {
  const hydrated = useHydrated();
  const references = useRecentBookings((state) => state.references);
  const { data: bookings = [] } = useQuery({ queryKey: ["recent-bookings", references], queryFn: async () => (await Promise.all(references.map((ref) => api.bookings.get(ref)))).filter((item) => !!item), enabled: hydrated && references.length > 0 });

  return (
    <div className="space-y-10">
      {hydrated && bookings.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold">Bookings started on this device</h2>
          <ul className="space-y-3">
            {bookings.map((booking) => (
              <li key={booking!.id}>
                <Link href={booking!.status === "Pending Payment" ? `/booking/payment?ref=${booking!.reference}` : `/booking/confirmation?ref=${booking!.reference}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-4 hover:border-brand">
                  <span><span className="block font-semibold">{booking!.title}</span><span className="text-xs text-ink-muted">{booking!.reference}</span></span>
                  <span className="flex items-center gap-3"><span className="font-bold tabular-nums">{formatInr(booking!.price.total)}</span><StatusBadge status={booking!.status} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="mb-4 text-xl font-bold">Start a new booking</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {starts.map((item) => <li key={item.href}><Link href={item.href} className="flex items-center gap-3 rounded-lg border border-line p-5 font-semibold hover:border-brand hover:text-brand"><item.icon className="size-6 text-brand" aria-hidden />{item.label}</Link></li>)}
        </ul>
      </section>
    </div>
  );
}

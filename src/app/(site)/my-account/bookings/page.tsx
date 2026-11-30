"use client";

import type { BookingCategory } from "@travel/types";
import { CalendarCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AccountHeading, Panel } from "@/components/account/account-shell";
import { categoryLabel, StatusBadge } from "@/components/account/status-badge";
import { useMyBookings } from "@/components/account/use-account";
import { EmptyState } from "@/components/site/empty-state";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { cn, formatInr } from "@/lib/utils";

const tabs: { label: string; categories?: BookingCategory[] }[] = [
  { label: "All" },
  { label: "Flights", categories: ["flight"] },
  { label: "Hotels", categories: ["hotel"] },
  { label: "Villas", categories: ["villa"] },
  { label: "Resorts", categories: ["resort"] },
  { label: "Holiday Packages", categories: ["package"] },
  { label: "Custom Packages", categories: ["custom-package"] },
  { label: "Vehicles", categories: ["vehicle"] },
];

export default function BookingsPage() {
  const { data: bookings = [], isLoading } = useMyBookings();
  const [tab, setTab] = useState(tabs[0]);
  const shown = tab.categories ? bookings.filter((booking) => tab.categories!.includes(booking.category)) : bookings;

  return (
    <>
      <AccountHeading title="My Bookings" description="Every booking made with your account email." />
      <div role="tablist" aria-label="Booking type" className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {tabs.map((item) => {
          const count = item.categories ? bookings.filter((booking) => item.categories!.includes(booking.category)).length : bookings.length;
          return <button key={item.label} role="tab" type="button" aria-selected={tab === item} onClick={() => setTab(item)} className={cn("h-10 shrink-0 rounded-md border px-3 text-sm font-semibold", tab === item ? "border-brand bg-brand text-on-dark" : "border-line bg-canvas hover:border-brand")}>{item.label} <span className="opacity-70">({count})</span></button>;
        })}
      </div>
      {isLoading ? <Panel><div className="h-24 animate-pulse rounded-md bg-surface" /></Panel> : shown.length === 0 ? (
        <EmptyState icon={CalendarCheck} title={`No ${tab.label === "All" ? "" : tab.label.toLowerCase() + " "}bookings yet`} action={<Button asChild><Link href="/holidays">Start planning</Link></Button>}>Bookings made with {"your account's"} email address show up here.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {shown.map((booking) => (
            <li key={booking.id}>
              <Link href={`/my-account/bookings/${booking.reference}`} className="flex gap-4 rounded-lg bg-canvas p-4 shadow-card transition-colors hover:ring-1 hover:ring-brand">
                {booking.image && <div className="relative hidden size-20 shrink-0 overflow-hidden rounded-md sm:block"><Image src={booking.image} alt="" fill sizes="80px" className="object-cover" /></div>}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold uppercase tracking-wide text-brand">{categoryLabel[booking.category]}</span><StatusBadge status={booking.status} /></div>
                  <p className="mt-1 truncate font-bold">{booking.title}</p>
                  <p className="truncate text-sm text-ink-muted">{booking.subtitle}</p>
                  <p className="mt-1 text-xs text-ink-muted">Ref {booking.reference} · Booked {formatDate(booking.createdAt)}</p>
                </div>
                <div className="shrink-0 text-right"><p className="font-bold tabular-nums">{formatInr(booking.price.total)}</p>{booking.travelStart && <p className="text-xs text-ink-muted">{formatDate(booking.travelStart, "d MMM")}</p>}</div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

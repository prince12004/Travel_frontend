"use client";

import { CreditCard } from "lucide-react";
import Link from "next/link";
import { AccountHeading, Panel } from "@/components/account/account-shell";
import { StatusBadge } from "@/components/account/status-badge";
import { useMyBookings } from "@/components/account/use-account";
import { EmptyState } from "@/components/site/empty-state";
import { formatDate } from "@/lib/format";
import { formatInr } from "@/lib/utils";

const PAID = ["Paid", "Supplier Pending", "Confirmed", "Refund Pending", "Refunded"];

export default function PaymentsPage() {
  const { data: bookings = [] } = useMyBookings();
  const due = bookings.filter((booking) => booking.status === "Pending Payment");
  const paid = bookings.filter((booking) => PAID.includes(booking.status));
  return (
    <>
      <AccountHeading title="My Payments" description="Amounts due and payments received." />
      <Panel className="mb-6">
        <h2 className="text-lg font-bold">Amount due</h2>
        {due.length === 0 ? <p className="mt-2 text-sm text-ink-muted">Nothing due right now.</p> : (
          <ul className="mt-3 divide-y divide-line">
            {due.map((booking) => (
              <li key={booking.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span><span className="block font-semibold">{booking.title}</span><span className="text-xs text-ink-muted">{booking.reference} · {formatDate(booking.createdAt)}</span></span>
                <span className="flex items-center gap-3"><strong className="tabular-nums">{formatInr(booking.price.total)}</strong><Link href={`/booking/payment?ref=${booking.reference}`} className="text-sm font-semibold text-brand hover:underline">Pay</Link></span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <h2 className="mb-3 text-lg font-bold">Payment history</h2>
      {paid.length === 0 ? <EmptyState icon={CreditCard} title="No payments yet">Payments you make will be listed here with their receipts.</EmptyState> : (
        <ul className="space-y-3">{paid.map((booking) => <li key={booking.id}><Panel className="flex items-center justify-between gap-3"><span>{booking.title}</span><StatusBadge status={booking.status} /></Panel></li>)}</ul>
      )}
    </>
  );
}

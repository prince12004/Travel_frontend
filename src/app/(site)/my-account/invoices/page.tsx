"use client";

import { FileText } from "lucide-react";
import Link from "next/link";
import { AccountHeading } from "@/components/account/account-shell";
import { useMyBookings } from "@/components/account/use-account";
import { EmptyState } from "@/components/site/empty-state";
import { formatDate } from "@/lib/format";
import { formatInr } from "@/lib/utils";

export default function InvoicesPage() {
  const { data: bookings = [] } = useMyBookings();
  const billable = bookings.filter((booking) => booking.status !== "Cancelled");
  return (
    <>
      <AccountHeading title="My Invoices" description="Tax invoices for paid bookings, and proforma invoices for bookings awaiting payment." />
      {billable.length === 0 ? <EmptyState icon={FileText} title="No invoices yet" /> : (
        <div className="overflow-x-auto rounded-lg bg-canvas shadow-card">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-4 py-3">Document</th><th className="px-4 py-3">Booking</th><th className="px-4 py-3">Date</th><th className="px-4 py-3 text-right">Amount</th></tr></thead>
            <tbody className="divide-y divide-line">
              {billable.map((booking) => (
                <tr key={booking.id}>
                  <td className="px-4 py-3"><Link href={`/my-account/invoices/${booking.reference}`} className="font-semibold text-brand hover:underline">{booking.status === "Pending Payment" ? "Proforma" : "Invoice"} {booking.reference}</Link></td>
                  <td className="px-4 py-3">{booking.title}</td>
                  <td className="px-4 py-3">{formatDate(booking.createdAt)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatInr(booking.price.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

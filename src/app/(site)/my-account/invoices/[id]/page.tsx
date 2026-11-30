"use client";

import { useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import Link from "next/link";
import { use } from "react";
import { useMyBookings } from "@/components/account/use-account";
import { PrintButton } from "@/components/detail/print-button";
import { EmptyState } from "@/components/site/empty-state";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { formatInr } from "@/lib/utils";

export default function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: bookings, isLoading } = useMyBookings();
  const { data: site } = useQuery({ queryKey: ["site"], queryFn: () => api.cms.site() });
  const booking = bookings?.find((item) => item.reference === id);
  if (isLoading) return null;
  if (!booking) return <EmptyState icon={FileText} title="Invoice not found" />;
  const proforma = booking.status === "Pending Payment";

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
        <Link href="/my-account/invoices" className="text-sm font-semibold text-brand hover:underline">← All invoices</Link>
        <PrintButton label="Download PDF" />
      </div>
      <article className="rounded-lg bg-canvas p-6 shadow-card md:p-10 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
          <div><p className="font-display text-xl font-semibold text-brand">{site?.name} {site?.suffix}</p><p className="text-xs text-ink-muted">{site?.address}</p></div>
          <div className="text-right"><h1 className="font-display text-2xl font-semibold">{proforma ? "Proforma invoice" : "Tax invoice"}</h1><p className="text-sm">No. {booking.reference}</p><p className="text-sm text-ink-muted">{formatDate(booking.createdAt)}</p></div>
        </header>
        <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div><p className="text-xs text-ink-muted">Billed to</p><p className="font-semibold">{booking.contact.name}</p><p>{booking.contact.email}</p><p>{booking.contact.mobile}</p></div>
          <div className="sm:text-right"><p className="text-xs text-ink-muted">For</p><p className="font-semibold">{booking.title}</p><p>{booking.subtitle}</p></div>
        </div>
        <table className="mt-8 w-full text-sm">
          <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted"><th className="py-2">Description</th><th className="py-2 text-right">Amount</th></tr></thead>
          <tbody>
            {booking.price.lines.map((line, index) => <tr key={line.label + index} className="border-b border-line"><td className="py-2">{line.label}{line.detail && <span className="block text-xs text-ink-muted">{line.detail}</span>}</td><td className="py-2 text-right tabular-nums">{line.kind === "discount" ? "−" : ""}{formatInr(line.amount)}</td></tr>)}
            <tr><td className="py-3 text-base font-bold">Total</td><td className="py-3 text-right text-base font-bold tabular-nums">{formatInr(booking.price.total)}</td></tr>
          </tbody>
        </table>
        <p className="mt-8 text-xs text-ink-muted">{proforma ? "Proforma only: not a tax invoice. Payment is due to confirm this booking." : "This is a computer-generated invoice."} Tax registration details are added once the company supplies them.</p>
      </article>
    </>
  );
}

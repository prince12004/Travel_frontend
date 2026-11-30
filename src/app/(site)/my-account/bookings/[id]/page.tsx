"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Circle, CreditCard, FileText, Loader2, Ticket, XCircle } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { AccountHeading, Panel } from "@/components/account/account-shell";
import { categoryLabel, StatusBadge } from "@/components/account/status-badge";
import { useMyBookings } from "@/components/account/use-account";
import { useExperience } from "@/components/layout/experience-provider";
import { EmptyState } from "@/components/site/empty-state";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api";
import { downloadCustomerPdf } from "@/lib/download";
import { formatDate } from "@/lib/format";
import { cn, formatInr } from "@/lib/utils";

const CANCELLABLE = ["Draft", "Pending Payment", "Payment Failed"];
const REFUND_STATES = ["Refund Pending", "Refunded"];

export default function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: bookings, isLoading } = useMyBookings();
  const { notify, setDialog } = useExperience();
  const client = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const booking = bookings?.find((item) => item.reference === id);
  const download = async (kind: "invoice" | "voucher", name: string) => {
    setBusy(true);
    try {
      await downloadCustomerPdf(`/me/bookings/${id}/pdf/${kind}`, name);
    } catch (failure) {
      notify(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) return <Panel><div className="h-40 animate-pulse rounded-md bg-surface" /></Panel>;
  if (!booking) return <EmptyState icon={Ticket} title="Booking not found" action={<Button variant="outline" asChild><Link href="/my-account/bookings">Back to bookings</Link></Button>}>We couldn&apos;t find {id} on your account.</EmptyState>;

  const cancel = async () => {
    setBusy(true);
    try {
      await api.bookings.requestCancellation(booking.reference);
      await client.invalidateQueries({ queryKey: ["bookings"] });
      notify("Booking cancelled");
      setConfirming(false);
    } catch (error) {
      notify(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const canCancel = CANCELLABLE.includes(booking.status);
  const confirmed = booking.status === "Confirmed";
  const paid = ["Paid", "Supplier Pending", "Confirmed", "Refund Pending", "Refunded"].includes(booking.status);

  return (
    <>
      <Link href="/my-account/bookings" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><ArrowLeft className="size-4" /> All bookings</Link>
      <AccountHeading title={booking.title} description={`${categoryLabel[booking.category]} · Ref ${booking.reference}`} action={<StatusBadge status={booking.status} />} />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel>
            <h2 className="text-lg font-bold">Travel information</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-ink-muted">Details</dt><dd className="font-semibold">{booking.subtitle}</dd></div>
              {booking.travelStart && <div><dt className="text-ink-muted">Dates</dt><dd className="font-semibold">{formatDate(booking.travelStart)}{booking.travelEnd && booking.travelEnd !== booking.travelStart ? ` – ${formatDate(booking.travelEnd)}` : ""}</dd></div>}
            </dl>
            <ul className="mt-4 divide-y divide-line border-t border-line">{booking.items.map((item) => <li key={item.ref} className="py-3 text-sm"><p className="font-semibold">{item.label}</p><p className="text-ink-muted">{item.detail}</p></li>)}</ul>
          </Panel>
          <Panel>
            <h2 className="text-lg font-bold">Travellers</h2>
            <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">{booking.travellers.map((traveller, index) => <li key={index} className="rounded-md bg-surface px-3 py-2">{traveller.title} {traveller.firstName} {traveller.lastName} <span className="text-xs capitalize text-ink-muted">· {traveller.type}</span></li>)}</ul>
            <p className="mt-4 text-sm text-ink-muted">Contact: {booking.contact.name} · {booking.contact.email} · {booking.contact.mobile}</p>
          </Panel>
          <Panel>
            <h2 className="text-lg font-bold">Status history</h2>
            <ol className="mt-4 space-y-4">
              {[...booking.history].reverse().map((entry, index) => (
                <li key={entry.at + entry.status} className="flex gap-3">
                  <Circle className={cn("mt-0.5 size-4 shrink-0", index === 0 ? "fill-brand text-brand" : "text-line")} aria-hidden />
                  <div><p className="text-sm font-semibold">{entry.status}</p><p className="text-xs text-ink-muted">{formatDate(entry.at, "d MMM yyyy, h:mm a")} · {entry.note}</p></div>
                </li>
              ))}
            </ol>
            {REFUND_STATES.includes(booking.status) && <p className="mt-4 rounded-md bg-brand-soft px-3 py-2 text-sm text-brand">Refunds go back to your original payment method within 7–14 working days of approval.</p>}
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel>
            <h2 className="text-lg font-bold">Payment</h2>
            <dl className="mt-3 space-y-1.5 text-sm">
              {booking.price.lines.map((line, index) => <div key={line.label + index} className="flex justify-between gap-3"><dt className="text-ink-muted">{line.label}</dt><dd className="tabular-nums">{line.kind === "discount" ? "−" : ""}{formatInr(line.amount)}</dd></div>)}
              <div className="flex justify-between border-t border-line pt-2 font-bold"><dt>Total</dt><dd className="tabular-nums">{formatInr(booking.price.total)}</dd></div>
            </dl>
            <p className="mt-3 text-sm">Payment status: <strong>{["Paid", "Supplier Pending", "Confirmed"].includes(booking.status) ? "Paid" : booking.status === "Cancelled" ? "Not charged" : "Unpaid"}</strong></p>
            {booking.status === "Pending Payment" && <Button className="mt-4 w-full" asChild><Link href={`/booking/payment?ref=${booking.reference}`}><CreditCard /> Pay now</Link></Button>}
          </Panel>
          <Panel>
            <h2 className="text-lg font-bold">Documents</h2>
            <div className="mt-3 grid gap-2">
              <Button variant="outline" asChild><Link href={`/my-account/invoices/${booking.reference}`}><FileText /> {booking.status === "Pending Payment" ? "Proforma invoice" : "Invoice"}</Link></Button>
              {paid && <Button variant="outline" disabled={busy} onClick={() => download("invoice", `INV-${booking.reference}.pdf`)}><FileText /> Tax invoice (PDF)</Button>}
              <Button variant="outline" disabled={!confirmed || busy} title={confirmed ? undefined : "Vouchers are issued once the booking is confirmed"} onClick={() => download("voucher", `voucher-${booking.reference}.pdf`)}><Ticket /> Travel voucher (PDF)</Button>
              {!confirmed && <p className="text-xs text-ink-muted">Vouchers are issued once payment is received and suppliers confirm.</p>}
            </div>
          </Panel>
          <Panel>
            <h2 className="text-lg font-bold">Need to change something?</h2>
            {canCancel ? (
              confirming ? (
                <div className="mt-3 space-y-2">
                  <p className="text-sm">Cancel {booking.reference}? Nothing has been charged, so there&apos;s no fee.</p>
                  <div className="flex gap-2"><Button variant="primary" className="bg-danger hover:bg-danger/90" disabled={busy} onClick={cancel}>{busy && <Loader2 className="animate-spin" />}Yes, cancel</Button><Button variant="ghost" onClick={() => setConfirming(false)}>Keep booking</Button></div>
                </div>
              ) : (
                <Button variant="outline" className="mt-3 w-full" onClick={() => setConfirming(true)}><XCircle /> Cancel booking</Button>
              )
            ) : booking.status === "Cancelled" ? (
              <p className="mt-3 text-sm text-ink-muted">This booking has been cancelled.</p>
            ) : (
              <Button variant="outline" className="mt-3 w-full" onClick={() => setDialog({ kind: "callback", topic: `Cancellation request for ${booking.reference}` })}>Request cancellation</Button>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

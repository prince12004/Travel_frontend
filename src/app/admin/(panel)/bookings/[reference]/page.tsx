"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileText, Loader2, Printer, Ticket, XCircle } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { inputClass, RelationSelect } from "@/components/admin/fields";
import { RequirePermission } from "@/components/admin/shell";
import { ActionDialog, Badge, Card, ErrorState, KeyValues, money, PageHeader, Spinner, useAdmin, when } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, adminDownload } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

interface Refund { id: string; amount: number; status: string; providerRefundId: string | null; createdAt: string }
interface Detail {
  reference: string; title: string; subtitle: string; status: string; dbStatus: string; category: string; channel: string; travelStart?: string; travelEnd?: string; createdAt: string; holdExpiresAt: string | null; internalNotes: string | null; userId: string | null;
  contact: { name: string; email: string; mobile: string };
  travellers: { title: string; firstName: string; lastName: string; type: string }[];
  items: { ref: string; label: string; detail: string }[];
  price: { lines: { label: string; amount: number; kind: string; detail?: string }[]; total: number };
  historyDetailed: { status: string; at: string; note: string; by: string }[];
  payments: { id: string; provider: string; orderId: string; paymentId: string | null; amount: number; status: string; failureReason: string | null; createdAt: string; refunds: Refund[] }[];
  invoices: { id: string; number: string; kind: string; amount: number; issuedAt: string }[];
  cancellations: { id: string; status: string; reason: string | null; charge: number; refundAmount: number; createdAt: string }[];
  commissions: { id: string; party: string; amount: number; settled: boolean }[];
  vendors: { id: string; vendorId: string; name: string; status: string; assigned: boolean; note: string | null; payable: number }[];
  canConfirm: boolean;
  voucherAvailable: boolean;
}

type DialogKind = "cancel" | "decision" | "refund" | "assign" | null;

function BookingDetail({ reference }: { reference: string }) {
  const { can, toast } = useAdmin();
  const client = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-booking", reference], queryFn: () => adminApi<Detail>(`/admin/bookings/${reference}`) });
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ reason: "", charge: 0, note: "", approve: true, refundId: "", method: "manual" as "manual" | "gateway" | "wallet", utr: "" });
  const [assign, setAssign] = useState({ vendorId: "", amount: 0, note: "" });

  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (isLoading || !data) return <Spinner />;

  const run = async (path: string, body?: unknown, success = "Saved") => {
    setBusy(true);
    try {
      const updated = await adminApi<Detail>(`/admin/bookings/${reference}/${path}`, { method: "POST", body: body ?? {} });
      client.setQueryData(["admin-booking", reference], updated);
      await client.invalidateQueries({ queryKey: ["admin-bookings"] });
      toast(success);
      setDialog(null);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "That didn't work", "error");
    } finally {
      setBusy(false);
    }
  };

  const openRequest = data.cancellations.find((item) => item.status === "REQUESTED");
  const pendingRefunds = data.payments.flatMap((payment) => payment.refunds.filter((refund) => refund.status === "PENDING").map((refund) => ({ ...refund, provider: payment.provider, gatewayPaid: !!payment.paymentId })));
  const paid = data.payments.filter((payment) => payment.status === "CAPTURED" || payment.status === "REFUNDED").reduce((sum, payment) => sum + payment.amount, 0);
  const cancellable = !["CANCELLED", "REFUNDED", "REFUND_PENDING"].includes(data.dbStatus);

  return (
    <>
      <PageHeader
        title={data.title}
        description={<span className="flex flex-wrap items-center gap-2">{data.reference} · {data.subtitle} <Badge>{data.dbStatus}</Badge></span>}
        back={{ href: "/admin/bookings", label: "Bookings" }}
        actions={
          <>
            {can("bookings.write") && data.canConfirm && <Button disabled={busy} onClick={() => run("confirm", undefined, "Booking confirmed")}><CheckCircle2 /> Confirm booking</Button>}
            {can("bookings.write") && openRequest && <Button variant="outline" onClick={() => setDialog("decision")}>Review cancellation request</Button>}
            {can("bookings.write") && cancellable && <Button variant="outline" onClick={() => { setForm((current) => ({ ...current, reason: "", charge: 0 })); setDialog("cancel"); }}><XCircle /> Cancel</Button>}
            {can("bookings.refund") && pendingRefunds.length > 0 && <Button onClick={() => { setForm((current) => ({ ...current, refundId: pendingRefunds[0].id, method: pendingRefunds[0].provider === "wallet" ? "wallet" : pendingRefunds[0].gatewayPaid ? "gateway" : "manual", utr: "" })); setDialog("refund"); }}>Process refund</Button>}
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card title="Booking">
            <KeyValues items={[["Type", data.category], ["Channel", data.channel], ["Travel", data.travelStart ? `${when(data.travelStart)}${data.travelEnd && data.travelEnd !== data.travelStart ? ` – ${when(data.travelEnd)}` : ""}` : "—"], ["Booked", when(data.createdAt, true)], ["Hold expires", data.holdExpiresAt ? when(data.holdExpiresAt, true) : "—"], ["Customer account", data.userId ? <Link key="c" href={`/admin/customers/${data.userId}`} className="text-brand hover:underline">View customer</Link> : "Guest booking"]]} />
            <ul className="mt-5 divide-y divide-line border-t border-line">{data.items.map((item) => <li key={item.ref} className="py-3 text-sm"><p className="font-semibold">{item.label}</p><p className="text-ink-muted">{item.detail}</p></li>)}</ul>
          </Card>
          <Card title="Contact and travellers">
            <KeyValues items={[["Name", data.contact.name], ["Email", <a key="e" href={`mailto:${data.contact.email}`} className="text-brand hover:underline">{data.contact.email}</a>], ["Mobile", <a key="m" href={`tel:${data.contact.mobile}`} className="text-brand hover:underline">{data.contact.mobile}</a>]]} />
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">{data.travellers.map((traveller, index) => <li key={index} className="rounded-md bg-surface px-3 py-2 text-sm">{traveller.title} {traveller.firstName} {traveller.lastName} <span className="text-xs capitalize text-ink-muted">· {traveller.type}</span></li>)}</ul>
          </Card>
          <Card title="Payments and refunds">
            {data.payments.length === 0 ? <p className="text-sm text-ink-muted">No payment has been attempted. Online payment needs a configured gateway.</p> : (
              <ul className="space-y-3">
                {data.payments.map((payment) => (
                  <li key={payment.id} className="rounded-md border border-line p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold capitalize">{payment.provider} · {money(payment.amount)}</span><Badge>{payment.status}</Badge></div>
                    <p className="mt-1 text-xs text-ink-muted">Order {payment.orderId}{payment.paymentId ? ` · Payment ${payment.paymentId}` : ""} · {when(payment.createdAt, true)}</p>
                    {payment.failureReason && <p className="mt-1 text-xs text-danger">{payment.failureReason}</p>}
                    {payment.refunds.map((refund) => <p key={refund.id} className="mt-2 flex flex-wrap items-center gap-2 text-xs">Refund {money(refund.amount)} <Badge>{refund.status}</Badge>{refund.providerRefundId && <span className="text-ink-muted">{refund.providerRefundId}</span>}</p>)}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Vendors" actions={can("bookings.write") && ["PAID", "SUPPLIER_PENDING", "CONFIRMED"].includes(data.dbStatus) && <Button size="sm" variant="outline" onClick={() => { setAssign({ vendorId: "", amount: 0, note: "" }); setDialog("assign"); }}>Assign vendor</Button>}>
            {!data.vendors.length ? <p className="text-sm text-ink-muted">No vendor on this booking. Stays and vehicles owned by vendors are requested automatically when paid; assign a local partner for anything else.</p> : (
              <ul className="divide-y divide-line text-sm">
                {data.vendors.map((vendor) => (
                  <li key={vendor.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
                    <span><Link href={`/admin/vendors/${vendor.vendorId}`} className="font-semibold text-brand hover:underline">{vendor.name}</Link>{vendor.assigned && <span className="ml-2 text-xs text-ink-muted">assigned by staff</span>}{vendor.note && <span className="block text-xs text-ink-muted">{vendor.note}</span>}</span>
                    <span className="flex items-center gap-2">{vendor.payable > 0 && <span className="tabular-nums">{money(vendor.payable)}</span>}<Badge>{vendor.status}</Badge></span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Status history">
            <ol className="space-y-3">{[...data.historyDetailed].reverse().map((entry, index) => <li key={index} className="text-sm"><div className="flex flex-wrap items-center gap-2"><Badge>{entry.status}</Badge><span className="text-xs text-ink-muted">{when(entry.at, true)} · {entry.by}</span></div><p className="mt-1 text-ink-muted">{entry.note}</p></li>)}</ol>
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Price">
            <dl className="space-y-1.5 text-sm">
              {data.price.lines.map((line, index) => <div key={index} className="flex justify-between gap-3"><dt className="text-ink-muted">{line.label}</dt><dd className="tabular-nums">{line.kind === "discount" ? "−" : ""}{money(line.amount)}</dd></div>)}
              <div className="flex justify-between border-t border-line pt-2 font-bold"><dt>Total</dt><dd className="tabular-nums">{money(data.price.total)}</dd></div>
              <div className="flex justify-between text-ink-muted"><dt>Paid</dt><dd className="tabular-nums">{money(paid)}</dd></div>
            </dl>
            {data.commissions.length > 0 && <ul className="mt-4 space-y-1 border-t border-line pt-3 text-xs text-ink-muted">{data.commissions.map((row) => <li key={row.id} className="flex justify-between"><span>{row.party.toLowerCase()} share{row.settled ? " (settled)" : ""}</span><span className="tabular-nums">{money(row.amount)}</span></li>)}</ul>}
          </Card>
          <Card title="Documents">
            <div className="grid gap-2">
              {data.invoices.map((invoice) => (
                <div key={invoice.id} className="flex gap-2">
                  <Button variant="outline" className="flex-1" asChild><Link href={`/admin/bookings/${reference}/document?kind=invoice&number=${invoice.number}`}><FileText /> {invoice.kind === "TAX" ? "Tax invoice" : "Proforma"} {invoice.number}</Link></Button>
                  <Button variant="ghost" aria-label={`Download ${invoice.number} as PDF`} onClick={() => adminDownload(`/admin/bookings/${reference}/pdf/invoice?number=${invoice.number}`, `${invoice.number}.pdf`).catch((failure) => toast(failure instanceof Error ? failure.message : "Couldn't download", "error"))}>PDF</Button>
                </div>
              ))}
              {can("bookings.write") && !(data.dbStatus === "CANCELLED" && !data.payments.some((payment) => payment.status === "CAPTURED")) && <Button variant="ghost" disabled={busy} onClick={() => run("invoice", undefined, "Invoice issued")}><Printer /> {data.payments.some((payment) => payment.status === "CAPTURED") ? "Issue tax invoice" : "Issue proforma invoice"}</Button>}
              {data.voucherAvailable ? (
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" asChild><Link href={`/admin/bookings/${reference}/document?kind=voucher`}><Ticket /> Travel voucher</Link></Button>
                  <Button variant="ghost" aria-label="Download voucher as PDF" onClick={() => adminDownload(`/admin/bookings/${reference}/pdf/voucher`, `voucher-${reference}.pdf`).catch((failure) => toast(failure instanceof Error ? failure.message : "Couldn't download", "error"))}>PDF</Button>
                </div>
              ) : <p className="text-xs text-ink-muted">The voucher becomes available once the booking is confirmed.</p>}
            </div>
          </Card>
          <Card title="Internal notes">
            {data.internalNotes ? <pre className="mb-3 whitespace-pre-wrap rounded-md bg-surface p-3 font-sans text-sm">{data.internalNotes}</pre> : <p className="mb-3 text-sm text-ink-muted">No notes yet. Notes are never shown to the customer.</p>}
            {can("bookings.write") && (
              <form onSubmit={(event) => { event.preventDefault(); if (form.note.trim()) void run("notes", { note: form.note }, "Note added").then(() => setForm((current) => ({ ...current, note: "" }))); }}>
                <textarea value={form.note} onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))} rows={3} placeholder="Add a note for the team" className={cn(inputClass, "py-2")} aria-label="Internal note" />
                <Button type="submit" size="sm" className="mt-2" disabled={busy || !form.note.trim()}>Add note</Button>
              </form>
            )}
          </Card>
        </div>
      </div>

      <ActionDialog open={dialog === "cancel"} onOpenChange={(open) => !open && setDialog(null)} title="Cancel this booking" description={paid ? `The customer has paid ${money(paid)}. A refund of the paid amount minus any charge will be opened.` : "Nothing has been paid; held rooms will be released."}>
        <form onSubmit={(event) => { event.preventDefault(); void run("cancel", { reason: form.reason, charge: form.charge }, "Booking cancelled"); }} className="space-y-4">
          <label className="block text-sm font-medium">Reason<textarea required minLength={3} value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))} rows={3} className={cn(inputClass, "py-2")} /></label>
          {paid > 0 && <label className="block text-sm font-medium">Cancellation charge (₹)<input type="number" min={0} max={paid} value={form.charge} onChange={(event) => setForm((current) => ({ ...current, charge: Number(event.target.value) }))} className={cn(inputClass, "h-10")} /></label>}
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDialog(null)}>Keep booking</Button><Button type="submit" variant="primary" className="bg-danger hover:bg-danger/90" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Cancel booking</Button></div>
        </form>
      </ActionDialog>

      <ActionDialog open={dialog === "decision"} onOpenChange={(open) => !open && setDialog(null)} title="Cancellation request" description={openRequest?.reason ?? "The customer asked to cancel."}>
        <form onSubmit={(event) => { event.preventDefault(); void run("cancellation-decision", { approve: form.approve, charge: form.charge, note: form.note }, form.approve ? "Request approved" : "Request declined"); }} className="space-y-4">
          <div className="flex gap-4 text-sm"><label className="flex items-center gap-2"><input type="radio" checked={form.approve} onChange={() => setForm((current) => ({ ...current, approve: true }))} className="accent-[var(--brand)]" /> Approve</label><label className="flex items-center gap-2"><input type="radio" checked={!form.approve} onChange={() => setForm((current) => ({ ...current, approve: false }))} className="accent-[var(--brand)]" /> Decline</label></div>
          {form.approve && paid > 0 && <label className="block text-sm font-medium">Cancellation charge (₹)<input type="number" min={0} max={paid} value={form.charge} onChange={(event) => setForm((current) => ({ ...current, charge: Number(event.target.value) }))} className={cn(inputClass, "h-10")} /></label>}
          <label className="block text-sm font-medium">Note<textarea value={form.note} onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))} rows={2} className={cn(inputClass, "py-2")} /></label>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDialog(null)}>Close</Button><Button type="submit" disabled={busy}>Save decision</Button></div>
        </form>
      </ActionDialog>

      <ActionDialog open={dialog === "refund"} onOpenChange={(open) => !open && setDialog(null)} title="Process refund" description="Gateway refunds go back to the customer's card or UPI. Manual refunds record a bank transfer you've already made.">
        <form onSubmit={(event) => { event.preventDefault(); void run("refund", { refundId: form.refundId, method: form.method, reference: form.method === "manual" ? form.utr : undefined }, "Refund processed"); }} className="space-y-4">
          <label className="block text-sm font-medium">Refund<select aria-label="Refund" value={form.refundId} onChange={(event) => setForm((current) => ({ ...current, refundId: event.target.value }))} className={cn(inputClass, "h-10")}>{pendingRefunds.map((refund) => <option key={refund.id} value={refund.id}>{money(refund.amount)} · {refund.provider}</option>)}</select></label>
          <div className="flex flex-wrap gap-4 text-sm">{pendingRefunds.find((refund) => refund.id === form.refundId)?.provider === "wallet" && <label className="flex items-center gap-2"><input type="radio" checked={form.method === "wallet"} onChange={() => setForm((current) => ({ ...current, method: "wallet" }))} className="accent-[var(--brand)]" /> Back to the agent&apos;s wallet</label>}<label className="flex items-center gap-2"><input type="radio" checked={form.method === "gateway"} onChange={() => setForm((current) => ({ ...current, method: "gateway" }))} className="accent-[var(--brand)]" /> Through the payment gateway</label><label className="flex items-center gap-2"><input type="radio" checked={form.method === "manual"} onChange={() => setForm((current) => ({ ...current, method: "manual" }))} className="accent-[var(--brand)]" /> Bank transfer already made</label></div>
          {form.method === "manual" && <label className="block text-sm font-medium">Bank transfer reference (UTR)<input required minLength={4} value={form.utr} onChange={(event) => setForm((current) => ({ ...current, utr: event.target.value }))} className={cn(inputClass, "h-10")} /></label>}
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDialog(null)}>Close</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Process refund</Button></div>
        </form>
      </ActionDialog>
    <ActionDialog open={dialog === "assign"} onOpenChange={(open) => !open && setDialog(null)} title="Assign a vendor" description="The vendor gets a reservation to accept. An amount is recorded as what they're owed and appears in their earnings.">
        <form onSubmit={(event) => { event.preventDefault(); void run("assign-vendor", { vendorId: assign.vendorId, amount: assign.amount, note: assign.note || undefined }, "Vendor assigned"); }} className="space-y-4">
          <label className="block text-sm font-medium">Vendor<RelationSelect resource="vendors" value={assign.vendorId || null} onChange={(vendorId) => setAssign({ ...assign, vendorId: vendorId ?? "" })} required /></label>
          <label className="block text-sm font-medium">Amount payable to the vendor (₹)<input type="number" min={0} value={assign.amount} onChange={(event) => setAssign({ ...assign, amount: Number(event.target.value) || 0 })} className={cn(inputClass, "h-10")} /></label>
          <label className="block text-sm font-medium">Instructions (optional)<textarea value={assign.note} onChange={(event) => setAssign({ ...assign, note: event.target.value })} rows={3} maxLength={1000} className={cn(inputClass, "py-2")} /></label>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setDialog(null)}>Cancel</Button><Button type="submit" disabled={busy || !assign.vendorId}>Assign</Button></div>
        </form>
      </ActionDialog>
    </>
  );
}

export default function BookingDetailPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  return <RequirePermission permission="bookings.read"><BookingDetail reference={reference} /></RequirePermission>;
}

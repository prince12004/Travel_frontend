"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Loader2, Ticket, Wallet } from "lucide-react";
import { use, useState, type FormEvent } from "react";
import { TextAreaBox } from "@/components/admin/editors";
import { ActionDialog, Badge, Card, ErrorState, KeyValues, PageHeader, Spinner, money, useAdmin, when } from "@/components/admin/ui";
import { usePartner } from "@/components/partner/shell";
import { Button } from "@/components/ui/button";
import { partnerApi, partnerDownload } from "@/lib/partner-api";

interface Detail {
  reference: string; title: string; subtitle: string; status: string; dbStatus: string; travelStart?: string; travelEnd?: string; createdAt: string; holdExpiresAt: string | null;
  contact: { name: string; email: string; mobile: string };
  travellers: { title: string; firstName: string; lastName: string; type: string }[];
  items: { ref: string; label: string; detail: string }[];
  price: { lines: { label: string; amount: number; kind: string; detail?: string }[]; total: number };
  history: { status: string; at: string; note?: string }[];
  payments: { provider: string; amount: number; status: string; createdAt: string; refunds: { amount: number; status: string }[] }[];
  cancellations: { status: string; reason: string | null; createdAt: string; refundAmount: number; charge: number }[];
  commission: number; commissionSettled: boolean;
  invoices: { number: string; kind: string; amount: number }[];
}

export default function AgentBooking({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  const client = useQueryClient();
  const { toast } = useAdmin();
  const { me, approved } = usePartner();
  const [busy, setBusy] = useState(false);
  const [cancel, setCancel] = useState(false);
  const [reason, setReason] = useState("");
  const { data, error, refetch } = useQuery({ queryKey: ["agent-booking", reference], queryFn: () => partnerApi<Detail>(`/agent/bookings/${reference}`) });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Spinner />;
  const set = (detail: Detail) => client.setQueryData(["agent-booking", reference], detail);
  const unpaid = ["PENDING_PAYMENT", "PAYMENT_FAILED"].includes(data.dbStatus);
  const expired = !!data.holdExpiresAt && new Date(data.holdExpiresAt) < new Date();
  const balance = me.wallet?.balance ?? 0;
  const openRequest = data.cancellations.find((item) => item.status === "REQUESTED");

  const pay = async () => {
    setBusy(true);
    try {
      set(await partnerApi<Detail>(`/agent/bookings/${reference}/pay-wallet`, { method: "POST" }));
      await client.invalidateQueries({ queryKey: ["partner-me"] });
      toast("Paid from your wallet. We're confirming with the supplier.");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Payment failed", "error");
    } finally {
      setBusy(false);
    }
  };
  const submitCancel = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      set(await partnerApi<Detail>(`/agent/bookings/${reference}/cancel`, { method: "POST", body: { reason } }));
      toast(unpaid ? "Booking cancelled" : "Cancellation requested. Our team will confirm any charges and the refund.");
      setCancel(false);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't cancel", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title={data.title}
        description={<span className="flex flex-wrap items-center gap-2">{data.reference} · {data.subtitle} <Badge>{data.dbStatus}</Badge></span>}
        back={{ href: "/agent/bookings", label: "Bookings" }}
        actions={approved && ["PENDING_PAYMENT", "PAYMENT_FAILED", "PAID", "SUPPLIER_PENDING", "CONFIRMED"].includes(data.dbStatus) && !openRequest && <Button variant="outline" onClick={() => { setReason(""); setCancel(true); }}>Cancel booking</Button>}
      />
      {unpaid && (
        <Card className="mb-6" title="Payment">
          {expired ? <p className="text-sm text-danger">The hold on this booking has expired. Please make a new booking.</p> : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm">
                <p>Total due <span className="font-bold tabular-nums">{money(data.price.total)}</span>{data.holdExpiresAt && <> · held until {when(data.holdExpiresAt, true)}</>}</p>
                <p className="text-ink-muted">Wallet balance {money(balance)}{balance < data.price.total && <> · add {money(data.price.total - balance)} to pay</>}</p>
              </div>
              <Button onClick={pay} disabled={busy || !approved || balance < data.price.total}>{busy ? <Loader2 className="animate-spin" /> : <Wallet />}Pay {money(data.price.total)} from wallet</Button>
            </div>
          )}
        </Card>
      )}
      {openRequest && <p className="mb-6 rounded-md bg-accent/20 px-4 py-3 text-sm text-accent-ink">Cancellation requested {when(openRequest.createdAt, true)}: {openRequest.reason}. Our team will confirm charges and any refund to your wallet.</p>}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card title="Booking">
            <KeyValues items={[["Travel", data.travelStart ? `${when(data.travelStart)}${data.travelEnd ? ` – ${when(data.travelEnd)}` : ""}` : "—"], ["Booked", when(data.createdAt, true)], ["Customer", data.contact.name], ["Contact", `${data.contact.mobile} · ${data.contact.email}`]]} />
            <ul className="mt-4 space-y-2 border-t border-line pt-4 text-sm">{data.items.map((item) => <li key={item.ref}><p className="font-semibold">{item.label}</p><p className="text-ink-muted">{item.detail}</p></li>)}</ul>
          </Card>
          <Card title="Travellers"><ul className="grid gap-2 text-sm sm:grid-cols-2">{data.travellers.map((traveller, index) => <li key={index} className="rounded-md bg-surface px-3 py-2">{traveller.title} {traveller.firstName} {traveller.lastName} <span className="text-xs text-ink-muted">· {traveller.type}</span></li>)}</ul></Card>
          <Card title="History"><ol className="space-y-2 text-sm">{data.history.map((entry, index) => <li key={index} className="flex gap-3"><span className="w-36 shrink-0 text-ink-muted">{when(entry.at, true)}</span><span><span className="font-semibold">{entry.status}</span>{entry.note && <span className="block text-ink-muted">{entry.note}</span>}</span></li>)}</ol></Card>
        </div>
        <div className="space-y-6">
          <Card title="Price">
            <dl className="space-y-1.5 text-sm">{data.price.lines.map((line, index) => <div key={index} className="flex justify-between gap-3"><dt className="text-ink-muted">{line.label}</dt><dd className="tabular-nums">{line.kind === "discount" ? "−" : ""}{money(line.amount)}</dd></div>)}</dl>
            <p className="mt-3 flex justify-between border-t border-line pt-3 font-bold"><span>Total</span><span className="tabular-nums">{money(data.price.total)}</span></p>
          </Card>
          <Card title="Your commission">
            <p className="text-2xl font-bold tabular-nums text-brand">{data.commission ? money(data.commission) : "—"}</p>
            <p className="mt-1 text-sm text-ink-muted">{!data.commission ? "Recorded once the booking is paid." : data.commissionSettled ? "Paid into your wallet." : "Paid into your wallet after the booking is confirmed."}</p>
          </Card>
          {(data.invoices.length > 0 || data.dbStatus === "CONFIRMED") && (
            <Card title="Documents">
              <div className="grid gap-2">
                {data.invoices.length > 0 && <Button variant="outline" onClick={() => partnerDownload(`/agent/bookings/${reference}/pdf/invoice`, `invoice-${reference}.pdf`).catch((failure) => toast(failure instanceof Error ? failure.message : "Couldn't download", "error"))}><FileText /> {data.invoices.some((invoice) => invoice.kind === "TAX") ? "Tax invoice" : "Proforma invoice"} (PDF)</Button>}
                {data.dbStatus === "CONFIRMED" && <Button variant="outline" onClick={() => partnerDownload(`/agent/bookings/${reference}/pdf/voucher`, `voucher-${reference}.pdf`).catch((failure) => toast(failure instanceof Error ? failure.message : "Couldn't download", "error"))}><Ticket /> Travel voucher (PDF)</Button>}
              </div>
            </Card>
          )}
          {data.payments.length > 0 && (
            <Card title="Payments">
              <ul className="space-y-2 text-sm">{data.payments.map((payment, index) => <li key={index}><div className="flex justify-between"><span>{payment.provider === "wallet" ? "Wallet" : payment.provider} · {when(payment.createdAt, true)}</span><span className="tabular-nums">{money(payment.amount)}</span></div><Badge>{payment.status}</Badge>{payment.refunds.map((refund, position) => <p key={position} className="text-xs text-ink-muted">Refund {money(refund.amount)} · {refund.status.toLowerCase()}</p>)}</li>)}</ul>
            </Card>
          )}
        </div>
      </div>
      <ActionDialog open={cancel} onOpenChange={setCancel} title="Cancel booking" description={unpaid ? "The booking is cancelled straight away and held rooms are released." : "This booking is paid, so our team reviews the request, confirms any cancellation charge and refunds the rest to your wallet."}>
        <form onSubmit={submitCancel} className="space-y-4">
          <TextAreaBox label="Reason" required value={reason} onChange={setReason} rows={3} />
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setCancel(false)}>Keep booking</Button><Button type="submit" disabled={busy || reason.trim().length < 3} className="bg-danger hover:bg-danger/90">{busy && <Loader2 className="animate-spin" />}{unpaid ? "Cancel booking" : "Request cancellation"}</Button></div>
        </form>
      </ActionDialog>
    </>
  );
}

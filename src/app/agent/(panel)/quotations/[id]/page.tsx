"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Printer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { Badge, ErrorState, PageHeader, Spinner, money, useAdmin, when } from "@/components/admin/ui";
import { usePartner } from "@/components/partner/shell";
import { Button } from "@/components/ui/button";
import { partnerApi, partnerDownload } from "@/lib/partner-api";

interface Quotation {
  id: string; reference: string; status: string; marginPc: number; netAmount: number; sellAmount: number; validUntil: string; createdAt: string; notes: string | null; bookingReference: string | null; expired: boolean;
  customer: { name: string; mobile: string; email: string | null };
  items: { id: string; kind: string; label: string; detail: string | null; netAmount: number; sellAmount: number; quote: unknown }[];
  agency: { name: string; logoUrl: string | null; address: string; gstin: string | null; email: string; mobile: string | null };
}

const NEXT: Record<string, { status: string; label: string }[]> = {
  DRAFT: [{ status: "SENT", label: "Mark as sent" }],
  SENT: [{ status: "ACCEPTED", label: "Customer accepted" }, { status: "DECLINED", label: "Customer declined" }],
  ACCEPTED: [{ status: "SENT", label: "Back to sent" }],
  DECLINED: [{ status: "SENT", label: "Reopen" }],
};

export default function QuotationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const client = useQueryClient();
  const { toast } = useAdmin();
  const { approved } = usePartner();
  const [busy, setBusy] = useState(false);
  const { data, error, refetch } = useQuery({ queryKey: ["agent-quotation", id], queryFn: () => partnerApi<Quotation>(`/agent/quotations/${id}`) });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Spinner />;
  const setStatus = async (status: string) => {
    setBusy(true);
    try {
      client.setQueryData(["agent-quotation", id], await partnerApi<Quotation>(`/agent/quotations/${id}`, { method: "PATCH", body: { status } }));
      toast("Quotation updated");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't update", "error");
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!window.confirm(`Delete quotation ${data.reference}?`)) return;
    try {
      await partnerApi(`/agent/quotations/${id}`, { method: "DELETE" });
      toast("Quotation deleted");
      router.replace("/agent/quotations");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't delete", "error");
    }
  };
  return (
    <>
      <div className="print:hidden">
        <PageHeader
          title={data.reference}
          description={<span className="flex flex-wrap items-center gap-2"><Badge>{data.status}</Badge>{data.expired && data.status !== "BOOKED" && <Badge tone="bad">EXPIRED</Badge>}<span>Your cost {money(data.netAmount)} · margin {data.marginPc}% ({money(data.sellAmount - data.netAmount)}). Not shown on the quotation.</span></span>}
          back={{ href: "/agent/quotations", label: "Quotations" }}
          actions={<>
            {NEXT[data.status]?.map((next) => <Button key={next.status} size="sm" variant="outline" disabled={busy} onClick={() => setStatus(next.status)}>{next.label}</Button>)}
            {["DRAFT", "DECLINED"].includes(data.status) && <Button size="sm" variant="ghost" onClick={remove}>Delete</Button>}
            <Button size="sm" variant="outline" onClick={() => window.print()}><Printer /> Print</Button>
            <Button size="sm" onClick={() => partnerDownload(`/agent/quotations/${id}/pdf`, `${data.reference}.pdf`).catch((failure) => toast(failure instanceof Error ? failure.message : "Couldn't download", "error"))}><Download /> Download PDF</Button>
          </>}
        />
        {data.bookingReference && <p className="mb-4 rounded-md bg-brand-soft px-4 py-3 text-sm text-brand">Booked as <Link href={`/agent/bookings/${data.bookingReference}`} className="font-semibold underline">{data.bookingReference}</Link>.</p>}
        {approved && !data.expired && data.status !== "DECLINED" && (
          <div className="mb-4 flex flex-wrap gap-2">
            {data.items.map((item, index) => <Button key={item.id} size="sm" asChild><Link href={`/agent/bookings/new?quotation=${data.id}&item=${index}`}>Book {data.items.length > 1 ? `item ${index + 1}` : "this trip"}</Link></Button>)}
          </div>
        )}
      </div>

      {/* The customer-facing quotation: agency branding and selling prices only. */}
      <article className="mx-auto max-w-3xl rounded-lg bg-canvas p-8 shadow-card print:max-w-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- agency logo is served by the API */}
            {data.agency.logoUrl && <img src={data.agency.logoUrl} alt="" className="h-14 max-w-40 object-contain" />}
            <div><p className="font-display text-xl font-semibold text-brand">{data.agency.name}</p><p className="text-xs text-ink-muted">{data.agency.address}</p><p className="text-xs text-ink-muted">{[data.agency.mobile, data.agency.email].filter(Boolean).join(" · ")}{data.agency.gstin ? ` · GSTIN ${data.agency.gstin}` : ""}</p></div>
          </div>
          <div className="text-right text-sm"><p className="font-display text-2xl font-semibold">Quotation</p><p className="text-ink-muted">{data.reference}</p><p className="text-ink-muted">Issued {when(data.createdAt)}</p><p className="font-semibold">Valid until {when(data.validUntil)}</p></div>
        </header>
        <section className="mt-6 text-sm"><p className="text-xs uppercase tracking-wide text-ink-muted">Prepared for</p><p className="font-semibold">{data.customer.name}</p><p className="text-ink-muted">{[data.customer.mobile, data.customer.email].filter(Boolean).join(" · ")}</p></section>
        <table className="mt-6 w-full text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted"><tr><th className="py-2">Item</th><th className="py-2 text-right">Price</th></tr></thead>
          <tbody className="divide-y divide-line">
            {data.items.map((item) => <tr key={item.id}><td className="py-3"><p className="font-semibold">{item.label}</p>{item.detail && <p className="text-ink-muted">{item.detail}</p>}</td><td className="py-3 text-right tabular-nums">{money(item.sellAmount)}</td></tr>)}
          </tbody>
          <tfoot><tr className="border-t-2 border-ink"><td className="py-3 font-bold">Total (taxes and fees included)</td><td className="py-3 text-right text-lg font-bold tabular-nums">{money(data.sellAmount)}</td></tr></tfoot>
        </table>
        {data.notes && <section className="mt-6 rounded-md bg-surface p-4 text-sm"><p className="font-semibold">Notes</p><p className="mt-1 whitespace-pre-line">{data.notes}</p></section>}
        <p className="mt-6 text-xs text-ink-muted">Prices and availability are confirmed at the time of booking. This quotation is valid until the date shown.</p>
      </article>
    </>
  );
}

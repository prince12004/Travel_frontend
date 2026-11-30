"use client";

import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, use } from "react";
import { RequirePermission } from "@/components/admin/shell";
import { ErrorState, money, PageHeader, Spinner, when } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, API_URL } from "@/lib/admin-api";

interface Detail {
  reference: string; title: string; subtitle: string; dbStatus: string; travelStart?: string; travelEnd?: string; createdAt: string;
  contact: { name: string; email: string; mobile: string };
  travellers: { title: string; firstName: string; lastName: string; type: string }[];
  items: { ref: string; label: string; detail: string }[];
  price: { lines: { label: string; amount: number; kind: string; detail?: string }[]; total: number };
  invoices: { number: string; kind: string; amount: number; issuedAt: string }[];
}
interface Site { name: string; suffix: string; address: string; phone: string; email: string }

/** Printable invoice or voucher; the browser's "Save as PDF" produces the file. */
function Document({ reference }: { reference: string }) {
  const params = useSearchParams();
  const kind = params.get("kind") === "voucher" ? "voucher" : "invoice";
  const booking = useQuery({ queryKey: ["admin-booking", reference], queryFn: () => adminApi<Detail>(`/admin/bookings/${reference}`) });
  const site = useQuery({ queryKey: ["site"], queryFn: async () => (await fetch(`${API_URL}/api/v1/cms/site`)).json() as Promise<Site> });
  if (booking.error) return <ErrorState error={booking.error} />;
  if (!booking.data || !site.data) return <Spinner />;
  const data = booking.data;
  const invoice = data.invoices.find((item) => item.number === params.get("number")) ?? data.invoices[0];
  if (kind === "voucher" && data.dbStatus !== "CONFIRMED") return <ErrorState error={new Error("Vouchers are only issued for confirmed bookings.")} />;
  if (kind === "invoice" && !invoice) return <ErrorState error={new Error("Issue an invoice from the booking page first.")} />;

  return (
    <>
      <div className="print:hidden"><PageHeader title={kind === "voucher" ? "Travel voucher" : invoice.kind === "TAX" ? "Tax invoice" : "Proforma invoice"} back={{ href: `/admin/bookings/${reference}`, label: reference }} actions={<Button onClick={() => window.print()}><Printer /> Print or save as PDF</Button>} /></div>
      <article className="mx-auto max-w-3xl rounded-lg bg-canvas p-8 shadow-card print:max-w-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
          <div><p className="font-display text-xl font-semibold text-brand">{site.data.name} {site.data.suffix}</p><p className="text-xs text-ink-muted">{site.data.address}</p><p className="text-xs text-ink-muted">{site.data.phone} · {site.data.email}</p></div>
          <div className="text-right"><h1 className="font-display text-2xl font-semibold">{kind === "voucher" ? "Travel voucher" : invoice.kind === "TAX" ? "Tax invoice" : "Proforma invoice"}</h1><p className="text-sm">{kind === "voucher" ? `Booking ${data.reference}` : `No. ${invoice.number}`}</p><p className="text-sm text-ink-muted">{when(kind === "voucher" ? new Date() : invoice.issuedAt)}</p></div>
        </header>
        <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div><p className="text-xs text-ink-muted">{kind === "voucher" ? "Lead traveller" : "Billed to"}</p><p className="font-semibold">{data.contact.name}</p><p>{data.contact.email}</p><p>{data.contact.mobile}</p></div>
          <div className="sm:text-right"><p className="text-xs text-ink-muted">Booking</p><p className="font-semibold">{data.title}</p><p>{data.subtitle}</p>{data.travelStart && <p>{when(data.travelStart)}{data.travelEnd ? ` – ${when(data.travelEnd)}` : ""}</p>}</div>
        </div>
        {kind === "voucher" ? (
          <>
            <h2 className="mt-8 font-display text-xl font-semibold">Services</h2>
            <ul className="mt-3 divide-y divide-line border-y border-line text-sm">{data.items.map((item) => <li key={item.ref} className="py-3"><p className="font-semibold">{item.label}</p><p className="text-ink-muted">{item.detail}</p></li>)}</ul>
            <h2 className="mt-6 font-display text-xl font-semibold">Travellers</h2>
            <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">{data.travellers.map((traveller, index) => <li key={index}>{traveller.title} {traveller.firstName} {traveller.lastName} <span className="capitalize text-ink-muted">({traveller.type})</span></li>)}</ul>
            <p className="mt-8 text-xs text-ink-muted">Show this voucher at check-in with government photo ID. For help call {site.data.phone}.</p>
          </>
        ) : (
          <>
            <table className="mt-8 w-full text-sm">
              <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted"><th className="py-2">Description</th><th className="py-2 text-right">Amount</th></tr></thead>
              <tbody>
                {data.price.lines.map((line, index) => <tr key={index} className="border-b border-line"><td className="py-2">{line.label}{line.detail && <span className="block text-xs text-ink-muted">{line.detail}</span>}</td><td className="py-2 text-right tabular-nums">{line.kind === "discount" ? "−" : ""}{money(line.amount)}</td></tr>)}
                <tr><td className="py-3 text-base font-bold">Total</td><td className="py-3 text-right text-base font-bold tabular-nums">{money(data.price.total)}</td></tr>
              </tbody>
            </table>
            <p className="mt-8 text-xs text-ink-muted">{invoice.kind === "PROFORMA" ? "Proforma only: not a tax invoice. Payment is due to confirm this booking." : "This is a computer-generated invoice."} GSTIN and tax registration details are added once the company supplies them.</p>
          </>
        )}
      </article>
    </>
  );
}

export default function BookingDocumentPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  return <RequirePermission permission="bookings.read"><Suspense><Document reference={reference} /></Suspense></RequirePermission>;
}

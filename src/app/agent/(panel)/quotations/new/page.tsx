"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { TextAreaBox, TextBox } from "@/components/admin/editors";
import { inputClass } from "@/components/admin/fields";
import { ActionDialog, Card, PageHeader, useAdmin } from "@/components/admin/ui";
import { CustomerForm, type AgentCustomer } from "@/components/partner/customer-form";
import { blankQuote, PriceSummary, QuoteBuilder, quoteComplete, type Quote } from "@/components/partner/quote-builder";
import { RequireApproved, usePartner } from "@/components/partner/shell";
import { Button } from "@/components/ui/button";
import { partnerApi, type Paged } from "@/lib/partner-api";
import { cn } from "@/lib/utils";

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

function NewQuotation() {
  const router = useRouter();
  const params = useSearchParams();
  const { me } = usePartner();
  const { toast } = useAdmin();
  const customers = useQuery({ queryKey: ["agent-customers", "all"], queryFn: () => partnerApi<Paged<AgentCustomer>>("/agent/customers?pageSize=50") });
  const first = params.get("stay") ? blankQuote("stay", params.get("stay")!) : blankQuote("package", params.get("package") ?? "");
  const [form, setForm] = useState({ customerId: "", marginPc: String(me.profile.defaultMarginPc ?? 0), validUntil: inDays(14), notes: "" });
  const [items, setItems] = useState<Quote[]>([first]);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const margin = Number(form.marginPc) || 0;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.customerId) return setError("Choose a customer.");
    if (!items.every(quoteComplete)) return setError("Complete every item: choose the listing and dates.");
    setBusy(true);
    setError("");
    try {
      const saved = await partnerApi<{ id: string }>("/agent/quotations", { method: "POST", body: { customerId: form.customerId, marginPc: margin, validUntil: form.validUntil, notes: form.notes || undefined, items: items.map((quote) => ({ quote })) } });
      toast("Quotation created");
      router.replace(`/agent/quotations/${saved.id}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn't create the quotation");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="New quotation" back={{ href: "/agent/quotations", label: "Quotations" }} />
      <form onSubmit={submit} className="space-y-6">
        <Card title="Customer and terms">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="quote-customer" className="block text-sm font-medium">Customer</label>
              <div className="flex gap-2">
                <select id="quote-customer" value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value })} className={cn(inputClass, "h-10")} required>
                  <option value="">{customers.isLoading ? "Loading…" : "Choose a customer"}</option>
                  {customers.data?.items.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.mobile}</option>)}
                </select>
                <Button type="button" variant="outline" className="mt-1.5 h-10 shrink-0" onClick={() => setAdding(true)}><Plus /> New</Button>
              </div>
            </div>
            <TextBox label="Your margin (%)" type="number" min={0} max={100} step="0.5" value={form.marginPc} onChange={(marginPc) => setForm({ ...form, marginPc })} />
            <TextBox label="Valid until" type="date" min={inDays(0)} value={form.validUntil} onChange={(validUntil) => setForm({ ...form, validUntil })} />
            <TextAreaBox label="Note to the customer (optional)" value={form.notes} onChange={(notes) => setForm({ ...form, notes })} rows={2} className="sm:col-span-4" />
          </div>
        </Card>
        {items.map((quote, index) => (
          <Card key={index} title={`Item ${index + 1}`} actions={items.length > 1 && <Button type="button" size="sm" variant="ghost" onClick={() => setItems(items.filter((_, position) => position !== index))} aria-label={`Remove item ${index + 1}`}><Trash2 /></Button>}>
            <QuoteBuilder value={quote} onChange={(next) => setItems(items.map((item, position) => (position === index ? next : item)))} />
            <div className="mt-4"><PriceSummary quote={quote} marginPc={margin} /></div>
          </Card>
        ))}
        <Button type="button" variant="outline" onClick={() => setItems([...items, blankQuote("package")])} disabled={items.length >= 10}><Plus /> Add another item</Button>
        <p className="text-sm text-ink-muted">Prices are checked again when the quotation is saved and when you book. Taxes and fees are included in the customer price.</p>
        {error && <p role="alert" className="rounded-md bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-surface/95 py-3 backdrop-blur"><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Create quotation</Button></div>
      </form>
      <ActionDialog open={adding} onOpenChange={setAdding} title="Add customer">
        {adding && <CustomerForm onCancel={() => setAdding(false)} onSaved={async (customer) => { await customers.refetch(); setForm((current) => ({ ...current, customerId: customer.id })); setAdding(false); }} />}
      </ActionDialog>
    </>
  );
}

export default function Page() {
  return <RequireApproved what="You can create quotations"><Suspense><NewQuotation /></Suspense></RequireApproved>;
}

"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { TextBox } from "@/components/admin/editors";
import { inputClass } from "@/components/admin/fields";
import { Card, PageHeader, Spinner, useAdmin } from "@/components/admin/ui";
import { blankQuote, PriceSummary, QuoteBuilder, quoteComplete, type Quote } from "@/components/partner/quote-builder";
import { RequireApproved } from "@/components/partner/shell";
import { Button } from "@/components/ui/button";
import { partnerApi } from "@/lib/partner-api";
import { cn } from "@/lib/utils";

type Traveller = { title: string; firstName: string; lastName: string; type: "adult" | "child" };
interface QuotationItems { id: string; reference: string; customer: { name: string; mobile: string; email: string | null }; items: { quote: Quote }[] }

const travellersFor = (quote: Quote, current: Traveller[]): Traveller[] => {
  const wanted: Traveller["type"][] = [...Array(quote.adults).fill("adult"), ...Array(quote.children).fill("child")];
  return wanted.map((type, index) => (current[index]?.type === type ? current[index] : { title: type === "adult" ? "Mr" : "Mstr", firstName: "", lastName: "", type }));
};

function NewBooking() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useAdmin();
  const quotationId = params.get("quotation");
  const quotation = useQuery({ queryKey: ["agent-quotation", quotationId], queryFn: () => partnerApi<QuotationItems>(`/agent/quotations/${quotationId}`), enabled: !!quotationId });
  const [quote, setQuote] = useState<Quote | null>(quotationId ? null : params.get("stay") ? blankQuote("stay", params.get("stay")!) : blankQuote("package", params.get("package") ?? ""));
  const [travellers, setTravellers] = useState<Traveller[]>([]);
  const [contact, setContact] = useState({ name: "", email: "", mobile: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!quotation.data || quote) return;
    const item = quotation.data.items[Number(params.get("item") ?? 0)];
    if (item) setQuote(item.quote);
    setContact({ name: quotation.data.customer.name, email: quotation.data.customer.email ?? "", mobile: quotation.data.customer.mobile });
  }, [quotation.data, quote, params]);
  useEffect(() => { if (quote) setTravellers((current) => travellersFor(quote, current)); }, [quote]);

  if (quotationId && !quote) return <Spinner />;
  if (!quote) return null;
  const locked = !!quotationId;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!quoteComplete(quote)) return setError("Choose the listing and dates.");
    setBusy(true);
    setError("");
    try {
      const booking = await partnerApi<{ reference: string }>("/agent/bookings", { method: "POST", body: { quote, travellers, contact, quotationId: quotationId ?? undefined } });
      toast("Booking created. Rooms are held while you pay.");
      router.replace(`/agent/bookings/${booking.reference}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn't create the booking");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="New booking" description={quotation.data ? `From quotation ${quotation.data.reference}` : "Book for your customer. You pay from your wallet; your commission is paid after confirmation."} back={{ href: quotation.data ? `/agent/quotations/${quotation.data.id}` : "/agent/marketplace", label: quotation.data ? quotation.data.reference : "Marketplace" }} />
      <form onSubmit={submit} className="space-y-6">
        <Card title="Trip">
          <fieldset disabled={locked}><QuoteBuilder value={quote} onChange={setQuote} /></fieldset>
          {locked && <p className="mt-2 text-xs text-ink-muted">As quoted. To change it, create a new quotation.</p>}
          <div className="mt-4"><PriceSummary quote={quote} showSell={false} /></div>
        </Card>
        <Card title="Travellers">
          <p className="mb-3 text-sm text-ink-muted">Names exactly as on their ID or passport.</p>
          <div className="space-y-3">
            {travellers.map((traveller, index) => (
              <div key={index} className="grid gap-3 sm:grid-cols-[120px_1fr_1fr]">
                <label className="block text-sm font-medium">{traveller.type === "adult" ? `Adult ${index + 1}` : "Child"}
                  <select value={traveller.title} onChange={(event) => setTravellers(travellers.map((item, position) => (position === index ? { ...item, title: event.target.value } : item)))} className={cn(inputClass, "h-10")}>
                    {(traveller.type === "adult" ? ["Mr", "Ms", "Mrs"] : ["Mstr", "Miss"]).map((title) => <option key={title}>{title}</option>)}
                  </select>
                </label>
                <TextBox label="First name" required value={traveller.firstName} onChange={(firstName) => setTravellers(travellers.map((item, position) => (position === index ? { ...item, firstName } : item)))} />
                <TextBox label="Last name" required value={traveller.lastName} onChange={(lastName) => setTravellers(travellers.map((item, position) => (position === index ? { ...item, lastName } : item)))} />
              </div>
            ))}
          </div>
        </Card>
        <Card title="Customer contact">
          <div className="grid gap-4 sm:grid-cols-3">
            <TextBox label="Name" required value={contact.name} onChange={(name) => setContact({ ...contact, name })} />
            <TextBox label="Email" type="email" required value={contact.email} onChange={(email) => setContact({ ...contact, email })} />
            <TextBox label="Mobile" required value={contact.mobile} onChange={(mobile) => setContact({ ...contact, mobile: mobile.replace(/\D/g, "").slice(0, 10) })} />
          </div>
          <p className="mt-2 text-xs text-ink-muted">Booking updates and the voucher go to this contact.</p>
        </Card>
        {error && <p role="alert" className="rounded-md bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-surface/95 py-3 backdrop-blur"><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Create booking</Button></div>
      </form>
    </>
  );
}

export default function Page() {
  return <RequireApproved what="You can make bookings"><Suspense><NewBooking /></Suspense></RequireApproved>;
}

"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState, type FormEvent } from "react";
import { num, TextBox } from "@/components/admin/editors";
import { Field, ImagesInput, inputClass, TagsInput } from "@/components/admin/fields";
import { ActionDialog, Badge, Card, ErrorState, PageHeader, Spinner, Tabs, useAdmin } from "@/components/admin/ui";
import { RequireApproved } from "@/components/partner/shell";
import { Button } from "@/components/ui/button";
import { partnerApi } from "@/lib/partner-api";
import { cn } from "@/lib/utils";

interface VehicleForm {
  id?: string; status?: string; lastDecision?: { title: string; body: string } | null;
  name: string; code: string; categoryId: string; examples: string; seats: number; luggage: number; features: string[]; images: string[];
  pricing: { perDay: number; driverAllowancePerDay: number; perKm: number; minKmPerDay: number };
}
interface Calendar { month: string; dates: string[]; closed: string[] }

const blank = (): VehicleForm => ({ name: "", code: "", categoryId: "", examples: "", seats: 4, luggage: 2, features: [], images: [], pricing: { perDay: 0, driverAllowancePerDay: 0, perKm: 0, minKmPerDay: 250 } });

function ClosedDates({ id }: { id: string }) {
  const { toast } = useAdmin();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [range, setRange] = useState<{ from: string; to: string; closed: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  const { data, error } = useQuery({ queryKey: ["vehicle-calendar", id, month], queryFn: () => partnerApi<Calendar>(`/vendor/vehicles/${id}/availability?month=${month}`) });
  const shift = (delta: number) => { const date = new Date(`${month}-01T00:00:00Z`); date.setUTCMonth(date.getUTCMonth() + delta); setMonth(date.toISOString().slice(0, 7)); };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!range) return;
    setBusy(true);
    try {
      client.setQueryData(["vehicle-calendar", id, month], await partnerApi<Calendar>(`/vendor/vehicles/${id}/availability`, { method: "PUT", body: range }));
      toast(range.closed ? "Dates closed" : "Dates reopened");
      setRange(null);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't update", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="Availability" actions={<div className="flex items-center gap-1"><button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="grid size-8 place-items-center rounded-md hover:bg-surface"><ChevronLeft className="size-4" /></button><span className="w-24 text-center text-sm font-semibold">{month}</span><button type="button" onClick={() => shift(1)} aria-label="Next month" className="grid size-8 place-items-center rounded-md hover:bg-surface"><ChevronRight className="size-4" /></button></div>}>
      <p className="mb-3 text-sm text-ink-muted">Open by default. Close the days the vehicle isn&apos;t available (servicing, other bookings); trips covering a closed day can&apos;t be booked. Click a day to change it.</p>
      {error ? <ErrorState error={error} /> : !data ? <Spinner /> : (
        <div className="grid grid-cols-7 gap-1 sm:max-w-md">
          {data.dates.map((date) => {
            const closed = data.closed.includes(date);
            return <button key={date} type="button" onClick={() => setRange({ from: date, to: date, closed: !closed })} aria-label={`${date}: ${closed ? "closed" : "open"}`} className={cn("h-10 rounded-md text-sm font-semibold tabular-nums", closed ? "bg-surface text-ink-muted line-through" : "bg-brand-soft text-brand")}>{Number(date.slice(8))}</button>;
          })}
        </div>
      )}
      <ActionDialog open={!!range} onOpenChange={(open) => !open && setRange(null)} title={range?.closed ? "Close dates" : "Reopen dates"} description="Choose the date range to change.">
        {range && (
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-2 gap-3"><TextBox label="From" type="date" required value={range.from} onChange={(from) => setRange({ ...range, from })} /><TextBox label="To" type="date" required value={range.to} onChange={(to) => setRange({ ...range, to })} /></div>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={range.closed} onChange={(event) => setRange({ ...range, closed: event.target.checked })} className="size-4 accent-[var(--brand)]" /> Not available on these dates</label>
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setRange(null)}>Cancel</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Update</Button></div>
          </form>
        )}
      </ActionDialog>
    </Card>
  );
}

function VehicleEditor({ id }: { id: string }) {
  const creating = id === "new";
  const router = useRouter();
  const client = useQueryClient();
  const { can, toast } = useAdmin();
  const record = useQuery({ queryKey: ["vendor-vehicle", id], queryFn: () => partnerApi<VehicleForm>(`/vendor/vehicles/${id}`), enabled: !creating });
  const options = useQuery({ queryKey: ["vehicle-options"], queryFn: () => partnerApi<{ categories: { value: string; label: string }[] }>("/vendor/vehicle-options"), staleTime: 60_000 });
  const [form, setForm] = useState<VehicleForm | null>(creating ? blank() : null);
  const [tab, setTab] = useState<"details" | "availability">("details");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (record.data && !form) setForm(record.data); }, [record.data, form]);
  if (record.error) return <ErrorState error={record.error} onRetry={() => record.refetch()} />;
  if (!form) return <Spinner />;
  const set = (patch: Partial<VehicleForm>) => setForm((current) => ({ ...current!, ...patch }));
  const price = (patch: Partial<VehicleForm["pricing"]>) => set({ pricing: { ...form.pricing, ...patch } });
  const writable = can("catalog.write");

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const body = { name: form.name, code: form.code, categoryId: form.categoryId, examples: form.examples, seats: form.seats, luggage: form.luggage, features: form.features, images: form.images, pricing: form.pricing };
      const saved = await partnerApi<VehicleForm>(creating ? "/vendor/vehicles" : `/vendor/vehicles/${id}`, { method: creating ? "POST" : "PUT", body });
      toast(creating ? "Vehicle added. It goes live once our team approves it." : "Saved");
      await client.invalidateQueries({ queryKey: ["vendor-vehicles"] });
      if (creating) router.replace(`/vendor/vehicles/${saved.id}`);
      else setForm(saved);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title={creating ? "New vehicle" : form.name} description={!creating && <Badge>{form.status ?? "DRAFT"}</Badge>} back={{ href: "/vendor/vehicles", label: "My vehicles" }} />
      {(creating || form.status === "PENDING_APPROVAL") && <p className="mb-5 rounded-md bg-brand-soft px-4 py-3 text-sm text-brand">{creating ? "New vehicles go live after our team reviews them." : "Our team is reviewing this vehicle. You can keep editing it in the meantime."}</p>}
      {form.status === "REJECTED" && <div role="alert" className="mb-5 rounded-md bg-danger/10 px-4 py-3 text-sm text-danger"><p className="font-semibold">Not approved yet</p>{form.lastDecision?.body && <p className="mt-1">{form.lastDecision.body}</p>}<p className="mt-1">Make the changes and save: the vehicle goes back for review.</p></div>}
      {!creating && <Tabs value={tab} onChange={setTab} tabs={[{ value: "details", label: "Details & rates" }, { value: "availability", label: "Availability" }]} />}
      {tab === "availability" && !creating ? <ClosedDates id={id} /> : (
        <form onSubmit={save} className="space-y-6">
          <fieldset disabled={!writable} className="space-y-6">
            <Card title="Vehicle">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextBox label="Name" required value={form.name} onChange={(name) => set({ name })} placeholder="e.g. Toyota Innova Crysta" />
                <TextBox label="Code" required value={form.code} onChange={(code) => set({ code: code.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })} placeholder="e.g. goa-innova-crysta" />
                <label className="block text-sm font-medium">Category<select aria-label="Category" required value={form.categoryId} onChange={(event) => set({ categoryId: event.target.value })} className={cn(inputClass, "h-10")}><option value="">{options.data ? "Choose…" : "Loading…"}</option>{options.data?.categories.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
                <TextBox label="Similar models" required value={form.examples} onChange={(examples) => set({ examples })} placeholder="e.g. Innova Crysta or similar" />
                <TextBox label="Seats" type="number" min={1} max={80} value={form.seats} onChange={(value) => set({ seats: num(value) })} />
                <TextBox label="Luggage (bags)" type="number" min={0} max={80} value={form.luggage} onChange={(value) => set({ luggage: num(value) })} />
                <Field label="Features" className="sm:col-span-2"><TagsInput value={form.features} onChange={(features) => set({ features })} placeholder="e.g. AC, Carrier — press Enter" /></Field>
                <Field label="Photos" help="The first photo is the cover." className="sm:col-span-2"><ImagesInput value={form.images} onChange={(images) => set({ images })} /></Field>
              </div>
            </Card>
            <Card title="Rates (with driver)">
              <div className="grid gap-4 sm:grid-cols-4">
                <TextBox label="Rental per day (₹)" type="number" min={0} value={form.pricing.perDay} onChange={(value) => price({ perDay: num(value) })} />
                <TextBox label="Driver allowance per day (₹)" type="number" min={0} value={form.pricing.driverAllowancePerDay} onChange={(value) => price({ driverAllowancePerDay: num(value) })} />
                <TextBox label="Extra per km (₹)" type="number" min={0} value={form.pricing.perKm} onChange={(value) => price({ perKm: num(value) })} />
                <TextBox label="Included km per day" type="number" min={0} value={form.pricing.minKmPerDay} onChange={(value) => price({ minKmPerDay: num(value) })} />
              </div>
              <p className="mt-3 text-xs text-ink-muted">Customers see the daily rental plus the driver allowance for each day of their trip. Your earning is that amount minus the platform commission.</p>
            </Card>
          </fieldset>
          {error && <p role="alert" className="rounded-md bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
          {writable && <div className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-surface/95 py-3 backdrop-blur"><Button variant="ghost" asChild><Link href="/vendor/vehicles">Cancel</Link></Button><Button type="submit" disabled={saving}>{saving && <Loader2 className="animate-spin" />}Save vehicle</Button></div>}
        </form>
      )}
    </>
  );
}

export default function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const editor = <VehicleEditor key={id} id={id} />;
  return id === "new" ? <RequireApproved what="You can add vehicles">{editor}</RequireApproved> : editor;
}

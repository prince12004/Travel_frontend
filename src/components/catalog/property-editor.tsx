"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, ExternalLink, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { num, numOrNull, Repeater, SeoBlock, TextAreaBox, TextBox } from "@/components/admin/editors";
import { Field, ImageInput, ImagesInput, inputClass, TagsInput } from "@/components/admin/fields";
import { ActionDialog, Badge, Card, ErrorState, PageHeader, Spinner, Tabs, useAdmin, useApi } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { qs } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

interface Room { code: string; name: string; description: string; maxAdults: number; maxChildren: number; bed: string; sizeSqFt: number; pricePerNight: number; inventory: number; features: string[]; image: string | null; active: boolean; seasonal: { label?: string | null; start: string; end: string; pricePerNight: number }[] }
export type EditorMode = "admin" | "vendor";
type Option = { value: string; label: string };

interface PropertyForm {
  id?: string; status?: string; lastDecision?: { title: string; body: string; createdAt: string } | null; name: string; slug: string; type: string; destinationId: string; cityId: string; vendorId: string | null; address: string; latitude: number; longitude: number;
  starRating: number | null; categoryId: string | null; bedrooms: number | null; bathrooms: number | null; maxGuests: number | null; privatePool: boolean | null; description: string; highlights: string[];
  images: string[]; amenityIds: string[]; rating: number; reviewCount: number; policy: { checkIn: string; checkOut: string; cancellation: string; children: string; pets: string; idProof: string }; rooms: Room[];
  seoTitle?: string | null; seoDescription?: string | null; seoNoindex?: boolean;
}

const blankRoom = (): Room => ({ code: "", name: "", description: "", maxAdults: 2, maxChildren: 1, bed: "King bed", sizeSqFt: 300, pricePerNight: 0, inventory: 5, features: [], image: null, active: true, seasonal: [] });
const blank = (): PropertyForm => ({ name: "", slug: "", type: "HOTEL", destinationId: "", cityId: "", vendorId: null, address: "", latitude: 0, longitude: 0, starRating: 4, categoryId: null, bedrooms: null, bathrooms: null, maxGuests: null, privatePool: null, description: "", highlights: [], images: [], amenityIds: [], rating: 0, reviewCount: 0, policy: { checkIn: "From 2:00 pm", checkOut: "Until 11:00 am", cancellation: "", children: "", pets: "", idProof: "Government photo ID required for every adult at check-in." }, rooms: [blankRoom()], seoTitle: "", seoDescription: "", seoNoindex: false });

interface Availability { month: string; dates: string[]; rooms: { code: string; name: string; nights: Record<string, { total: number; booked: number; held: number; closed: boolean }> }[] }

/** Destinations, cities, amenities and stay categories for the form: admin option lists, or the vendor's own endpoint. */
function useListingOptions(mode: EditorMode) {
  const api = useApi();
  return useQuery({
    queryKey: ["listing-options", mode],
    staleTime: 60_000,
    queryFn: async () => {
      if (mode === "vendor") return api<{ destinations: Option[]; cities: Option[]; amenities: Option[]; categories: Option[] }>("/vendor/options");
      const [destinations, cities, amenities] = await Promise.all(["destinations", "cities", "amenities"].map((resource) => api<Option[]>(`/admin/resources/${resource}/options`)));
      const categories = (await api<{ id: string; name: string; parentId: string | null; active: boolean }[]>("/admin/category-options?scope=stay")).map((row) => ({ value: row.id, label: `${row.parentId ? "— " : ""}${row.name}${row.active ? "" : " (off)"}` }));
      return { destinations, cities, amenities, categories };
    },
  });
}

function OptionSelect({ label, value, options, onChange }: { label: string; value: string; options: Option[] | undefined; onChange: (value: string) => void }) {
  return (
    <select aria-label={label} value={value} required onChange={(event) => onChange(event.target.value)} className={cn(inputClass, "h-10")} disabled={!options}>
      <option value="">{options ? "Choose…" : "Loading…"}</option>
      {options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}

function AvailabilityEditor({ id, base }: { id: string; base: string }) {
  const { can, toast } = useAdmin();
  const api = useApi();
  const client = useQueryClient();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const { data, isLoading, error } = useQuery({ queryKey: ["admin-availability", id, month], queryFn: () => api<Availability>(`${base}/${id}/availability${qs({ month })}`) });
  const [edit, setEdit] = useState<{ roomCode: string; from: string; to: string; total: string; closed: "" | "open" | "close" } | null>(null);
  const shift = (delta: number) => { const date = new Date(`${month}-01T00:00:00Z`); date.setUTCMonth(date.getUTCMonth() + delta); setMonth(date.toISOString().slice(0, 7)); };
  const save = async () => {
    if (!edit) return;
    try {
      const updated = await api<Availability>(`${base}/${id}/availability`, { method: "PUT", body: { roomCode: edit.roomCode, from: edit.from, to: edit.to, ...(edit.total !== "" ? { total: Number(edit.total) } : {}), ...(edit.closed ? { closed: edit.closed === "close" } : {}) } });
      client.setQueryData(["admin-availability", id, month], updated);
      toast("Availability updated");
      setEdit(null);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't update", "error");
    }
  };
  return (
    <Card title="Availability" actions={<div className="flex items-center gap-1"><button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="grid size-8 place-items-center rounded-md hover:bg-surface"><ChevronLeft className="size-4" /></button><span className="w-24 text-center text-sm font-semibold">{month}</span><button type="button" onClick={() => shift(1)} aria-label="Next month" className="grid size-8 place-items-center rounded-md hover:bg-surface"><ChevronRight className="size-4" /></button></div>}>
      {error ? <ErrorState error={error} /> : isLoading || !data ? <Spinner /> : (
        <>
          <p className="mb-3 text-xs text-ink-muted">Each cell shows rooms left (for sale minus booked and held). Grey cells are closed. Click a cell to change a date range.</p>
          <div className="overflow-x-auto">
            <table className="text-xs">
              <thead><tr><th className="sticky left-0 bg-canvas px-2 py-1 text-left">Room</th>{data.dates.map((date) => <th key={date} className="px-1 py-1 font-normal text-ink-muted">{date.slice(8)}</th>)}</tr></thead>
              <tbody>
                {data.rooms.map((room) => (
                  <tr key={room.code}>
                    <th scope="row" className="sticky left-0 bg-canvas px-2 py-1 text-left font-semibold">{room.name}</th>
                    {data.dates.map((date) => {
                      const night = room.nights[date];
                      const left = night.total - night.booked - night.held;
                      return (
                        <td key={date} className="p-0.5">
                          <button type="button" disabled={!can("catalog.write")} onClick={() => setEdit({ roomCode: room.code, from: date, to: date, total: String(night.total), closed: "" })} title={`${date}: ${night.total} for sale, ${night.booked} booked, ${night.held} held${night.closed ? ", closed" : ""}`} className={cn("h-8 w-8 rounded-sm font-semibold tabular-nums", night.closed ? "bg-surface text-ink-muted line-through" : left <= 0 ? "bg-danger/10 text-danger" : left <= 2 ? "bg-accent/20 text-accent-ink" : "bg-brand-soft text-brand")}>{night.closed ? "×" : left}</button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <ActionDialog open={!!edit} onOpenChange={(open) => !open && setEdit(null)} title="Update availability" description="Rooms for sale can't go below what's already booked or held.">
        {edit && (
          <form onSubmit={(event) => { event.preventDefault(); void save(); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-3"><TextBox label="From" type="date" required value={edit.from} onChange={(from) => setEdit({ ...edit, from })} /><TextBox label="To" type="date" required value={edit.to} onChange={(to) => setEdit({ ...edit, to })} /></div>
            <TextBox label="Rooms for sale" type="number" min={0} value={edit.total} onChange={(total) => setEdit({ ...edit, total })} />
            <label className="block text-sm font-medium">Open or close<select aria-label="Open or close" value={edit.closed} onChange={(event) => setEdit({ ...edit, closed: event.target.value as "" | "open" | "close" })} className={cn(inputClass, "h-10")}><option value="">Leave as is</option><option value="open">Open for sale</option><option value="close">Close (stop sale)</option></select></label>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button type="submit">Update</Button></div>
          </form>
        )}
      </ActionDialog>
    </Card>
  );
}

/**
 * Hotel, villa or resort editor with rooms, rates and availability. Staff use
 * it in the admin panel; vendors use it for their own listings, without the
 * platform-only fields (owner, ratings, SEO, approval).
 */
export function PropertyEditor({ id, mode }: { id: string; mode: EditorMode }) {
  const creating = id === "new";
  const vendorMode = mode === "vendor";
  const base = vendorMode ? "/vendor/properties" : "/admin/properties";
  const listPath = vendorMode ? "/vendor/listings" : "/admin/properties";
  const router = useRouter();
  const client = useQueryClient();
  const { can, toast } = useAdmin();
  const api = useApi();
  const record = useQuery({ queryKey: ["property-editor", mode, id], queryFn: () => api<PropertyForm>(`${base}/${id}`), enabled: !creating });
  const options = useListingOptions(mode);
  const vendors = useQuery({ queryKey: ["vendor-options"], queryFn: () => api<{ items: { userId: string; businessName: string }[] }>("/admin/vendors?pageSize=100"), enabled: !vendorMode && can("vendors.read") });
  const [form, setForm] = useState<PropertyForm | null>(creating ? blank() : null);
  const [tab, setTab] = useState<"details" | "rooms" | "availability">("details");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [approval, setApproval] = useState<{ decision: string; note: string } | null>(null);

  useEffect(() => { if (record.data && !form) setForm(record.data); }, [record.data, form]);
  if (record.error) return <ErrorState error={record.error} onRetry={() => record.refetch()} />;
  if (!form) return <Spinner />;
  const set = (patch: Partial<PropertyForm>) => setForm((current) => ({ ...current!, ...patch }));
  const writable = can("catalog.write");

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const body: Partial<typeof form> = { ...form }; delete body.id; delete body.status; delete body.lastDecision;
      delete body.rating; delete body.reviewCount;
      if (vendorMode) { delete body.vendorId; delete body.seoTitle; delete body.seoDescription; delete body.seoNoindex; }
      const saved = await api<PropertyForm>(creating ? base : `${base}/${id}`, { method: creating ? "POST" : "PUT", body });
      toast(creating ? "Listing created. It goes live once our team approves it." : "Saved");
      await client.invalidateQueries({ queryKey: ["admin-properties"] });
      await client.invalidateQueries({ queryKey: ["vendor-listings"] });
      if (creating) router.replace(`${listPath}/${saved.id}`);
      else setForm(saved);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  const decide = async () => {
    if (!approval) return;
    try {
      setForm(await api<PropertyForm>(`${base}/${id}/approval`, { method: "POST", body: { decision: approval.decision, note: approval.note || undefined } }));
      toast(approval.decision === "PUBLISHED" ? "Approved and live" : "Decision saved");
      setApproval(null);
      await client.invalidateQueries({ queryKey: ["admin-properties"] });
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't save", "error");
    }
  };

  return (
    <>
      <PageHeader
        title={creating ? (vendorMode ? "New listing" : "New property") : form.name}
        description={!creating && <Badge>{form.status ?? "DRAFT"}</Badge>}
        back={{ href: listPath, label: vendorMode ? "My listings" : "Properties" }}
        actions={!creating && <>
          {form.status === "PUBLISHED" && <Button variant="outline" size="sm" asChild><Link href={`/${form.type.toLowerCase()}s/${form.slug}`} target="_blank"><ExternalLink /> View on site</Link></Button>}
          {!vendorMode && can("catalog.approve") && form.status !== "PUBLISHED" && <Button size="sm" onClick={() => setApproval({ decision: "PUBLISHED", note: "" })}>Approve and publish</Button>}
          {!vendorMode && can("catalog.approve") && form.status !== "REJECTED" && <Button size="sm" variant="outline" onClick={() => setApproval({ decision: "REJECTED", note: "" })}>Reject</Button>}
        </>}
      />
      {vendorMode && (creating || form.status === "PENDING_APPROVAL") && <p className="mb-5 rounded-md bg-brand-soft px-4 py-3 text-sm text-brand">{creating ? "New listings go live after our team reviews them, usually within two working days." : "Our team is reviewing this listing. You can keep editing it in the meantime."}</p>}
      {vendorMode && form.status === "REJECTED" && <div role="alert" className="mb-5 rounded-md bg-danger/10 px-4 py-3 text-sm text-danger"><p className="font-semibold">Not approved yet</p>{form.lastDecision?.body && <p className="mt-1">{form.lastDecision.body}</p>}<p className="mt-1">Make the changes and save: the listing goes back for review.</p></div>}
      {!creating && <Tabs value={tab} onChange={setTab} tabs={[{ value: "details", label: "Details" }, { value: "rooms", label: "Rooms & rates", count: form.rooms.length }, { value: "availability", label: "Availability" }]} />}
      {tab === "availability" && !creating ? <AvailabilityEditor id={id} base={base} /> : (
        <form onSubmit={(event) => { event.preventDefault(); void save(); }} className="space-y-6">
          <fieldset disabled={!writable} className="space-y-6">
            {tab === "details" && (
              <>
                <Card title="Basics">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextBox label="Name" required value={form.name} onChange={(name) => set({ name })} />
                    <TextBox label="URL slug" required value={form.slug} onChange={(slug) => set({ slug: slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })} />
                    <label className="block text-sm font-medium">Type<select aria-label="Type" value={form.type} onChange={(event) => set({ type: event.target.value })} className={cn(inputClass, "h-10")}><option value="HOTEL">Hotel</option><option value="VILLA">Villa</option><option value="RESORT">Resort</option></select></label>
                    {!vendorMode && <label className="block text-sm font-medium">Vendor<select aria-label="Vendor" value={form.vendorId ?? ""} onChange={(event) => set({ vendorId: event.target.value || null })} className={cn(inputClass, "h-10")}><option value="">Platform-owned</option>{vendors.data?.items.map((vendor) => <option key={vendor.userId} value={vendor.userId}>{vendor.businessName}</option>)}</select></label>}
                    <Field label="Destination"><OptionSelect label="Destination" value={form.destinationId} options={options.data?.destinations} onChange={(destinationId) => set({ destinationId })} /></Field>
                    <Field label="City"><OptionSelect label="City" value={form.cityId} options={options.data?.cities} onChange={(cityId) => set({ cityId })} /></Field>
                    <TextBox label="Address" required value={form.address} onChange={(address) => set({ address })} className="sm:col-span-2" />
                    <TextBox label="Latitude" type="number" step="any" value={form.latitude} onChange={(value) => set({ latitude: num(value) })} />
                    <TextBox label="Longitude" type="number" step="any" value={form.longitude} onChange={(value) => set({ longitude: num(value) })} />
                    {form.type !== "VILLA" && <TextBox label="Star rating" type="number" min={1} max={5} value={form.starRating} onChange={(value) => set({ starRating: numOrNull(value) })} />}
                    <label className="block text-sm font-medium">Category<select aria-label="Category" value={form.categoryId ?? ""} onChange={(event) => set({ categoryId: event.target.value || null })} className={cn(inputClass, "h-10")}><option value="">None</option>{options.data?.categories.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
                    {form.type === "VILLA" && <>
                      <TextBox label="Bedrooms" type="number" min={0} value={form.bedrooms} onChange={(value) => set({ bedrooms: numOrNull(value) })} />
                      <TextBox label="Bathrooms" type="number" min={0} value={form.bathrooms} onChange={(value) => set({ bathrooms: numOrNull(value) })} />
                      <TextBox label="Sleeps" type="number" min={0} value={form.maxGuests} onChange={(value) => set({ maxGuests: numOrNull(value) })} />
                      <label className="flex items-center gap-2 self-end text-sm font-medium"><input type="checkbox" checked={!!form.privatePool} onChange={(event) => set({ privatePool: event.target.checked })} className="size-4 accent-[var(--brand)]" /> Private pool</label>
                    </>}
                    {!creating && <p className="self-end text-sm text-ink-muted sm:col-span-2">Guest rating: <strong className="text-ink">{form.reviewCount ? `${form.rating} / 5 from ${form.reviewCount} review${form.reviewCount === 1 ? "" : "s"}` : "no reviews yet"}</strong> (calculated from approved reviews)</p>}
                  </div>
                </Card>
                <Card title="Description, photos and amenities">
                  <div className="grid gap-4">
                    <TextAreaBox label="Description" required value={form.description} onChange={(description) => set({ description })} rows={4} />
                    <Field label="Highlights"><TagsInput value={form.highlights} onChange={(highlights) => set({ highlights })} /></Field>
                    <Field label="Photos" help="The first photo is the cover."><ImagesInput value={form.images} onChange={(images) => set({ images })} /></Field>
                    <Field label="Amenities"><div className="mt-2 flex flex-wrap gap-2">{options.data?.amenities.map((option) => <label key={option.value} className="flex items-center gap-2 rounded-md border border-line px-3 py-1.5 text-sm"><input type="checkbox" checked={form.amenityIds.includes(option.value)} onChange={(event) => set({ amenityIds: event.target.checked ? [...form.amenityIds, option.value] : form.amenityIds.filter((item) => item !== option.value) })} className="size-4 accent-[var(--brand)]" /> {option.label}</label>)}</div></Field>
                  </div>
                </Card>
                <Card title="Policies">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {(["checkIn", "checkOut", "cancellation", "children", "pets", "idProof"] as const).map((key) => <TextAreaBox key={key} label={{ checkIn: "Check-in", checkOut: "Check-out", cancellation: "Cancellation", children: "Children", pets: "Pets", idProof: "ID proof" }[key]} required value={form.policy[key]} onChange={(value) => set({ policy: { ...form.policy, [key]: value } })} rows={2} />)}
                  </div>
                </Card>
                {!vendorMode && <Card title="Search engines (SEO)"><SeoBlock value={form} onChange={(patch) => set(patch)} /></Card>}
              </>
            )}
            {(tab === "rooms" || creating) && (
              <Card title="Rooms and rates">
                <Repeater items={form.rooms} onChange={(rooms) => set({ rooms })} min={1} addLabel="Add room type" blank={blankRoom} render={(room, update) => (
                  <div className="space-y-3 pr-8">
                    <div className="grid gap-3 sm:grid-cols-4">
                      <TextBox label="Code" required value={room.code} onChange={(code) => update({ code: code.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })} placeholder="e.g. deluxe" />
                      <TextBox label="Name" required value={room.name} onChange={(name) => update({ name })} className="sm:col-span-2" />
                      <label className="flex items-center gap-2 self-end text-sm font-medium"><input type="checkbox" checked={room.active} onChange={(event) => update({ active: event.target.checked })} className="size-4 accent-[var(--brand)]" /> On sale</label>
                      <TextBox label="Price per night (₹)" type="number" min={0} value={room.pricePerNight} onChange={(value) => update({ pricePerNight: num(value) })} />
                      <TextBox label="Rooms of this type" type="number" min={0} value={room.inventory} onChange={(value) => update({ inventory: num(value) })} />
                      <TextBox label="Max adults" type="number" min={1} value={room.maxAdults} onChange={(value) => update({ maxAdults: num(value) })} />
                      <TextBox label="Max children" type="number" min={0} value={room.maxChildren} onChange={(value) => update({ maxChildren: num(value) })} />
                      <TextBox label="Bed" value={room.bed} onChange={(bed) => update({ bed })} />
                      <TextBox label="Size (sq ft)" type="number" min={0} value={room.sizeSqFt} onChange={(value) => update({ sizeSqFt: num(value) })} />
                    </div>
                    <TextAreaBox label="Description" required value={room.description} onChange={(description) => update({ description })} rows={2} />
                    <Field label="Features"><TagsInput value={room.features} onChange={(features) => update({ features })} /></Field>
                    <Field label="Room photo"><ImageInput value={room.image} onChange={(image) => update({ image })} /></Field>
                    <p className="text-sm font-bold">Seasonal rates</p>
                    <Repeater items={room.seasonal} onChange={(seasonal) => update({ seasonal })} addLabel="Add season" blank={() => ({ label: "Peak", start: "", end: "", pricePerNight: room.pricePerNight })} render={(season, change) => (
                      <div className="grid gap-3 pr-8 sm:grid-cols-4"><TextBox label="Label" value={season.label} onChange={(label) => change({ label })} /><TextBox label="From" type="date" required value={season.start} onChange={(start) => change({ start })} /><TextBox label="To" type="date" required value={season.end} onChange={(end) => change({ end })} /><TextBox label="Per night (₹)" type="number" min={0} value={season.pricePerNight} onChange={(value) => change({ pricePerNight: num(value) })} /></div>
                    )} />
                  </div>
                )} />
              </Card>
            )}
          </fieldset>
          {error && <p role="alert" className="rounded-md bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
          {writable && <div className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-surface/95 py-3 backdrop-blur"><Button variant="ghost" asChild><Link href={listPath}>Cancel</Link></Button><Button type="submit" disabled={saving}>{saving && <Loader2 className="animate-spin" />}{vendorMode ? "Save listing" : "Save property"}</Button></div>}
        </form>
      )}
      <ActionDialog open={!!approval} onOpenChange={(open) => !open && setApproval(null)} title={approval?.decision === "PUBLISHED" ? "Approve and publish" : "Reject listing"} description={approval?.decision === "PUBLISHED" ? "The property goes live on the website." : "The vendor sees your note."}>
        {approval && (
          <>
            <textarea value={approval.note} onChange={(event) => setApproval({ ...approval, note: event.target.value })} rows={3} placeholder={approval.decision === "REJECTED" ? "What needs to change? (required)" : "Note (optional)"} className={cn(inputClass, "py-2")} aria-label="Note" />
            <div className="mt-4 flex justify-end gap-2"><Button variant="ghost" onClick={() => setApproval(null)}>Cancel</Button><Button onClick={decide}>Save decision</Button></div>
          </>
        )}
      </ActionDialog>
    </>
  );
}

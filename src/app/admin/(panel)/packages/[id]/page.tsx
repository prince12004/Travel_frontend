"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { num, numOrNull, Repeater, SeoBlock, TextAreaBox, TextBox } from "@/components/admin/editors";
import { Field, ImageInput, ImagesInput, inputClass, TagsInput } from "@/components/admin/fields";
import { RequirePermission } from "@/components/admin/shell";
import { Card, ErrorState, PageHeader, Spinner, useAdmin } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/admin-api";
import { cn } from "@/lib/utils";


interface PackageForm {
  id?: string; title: string; slug: string; destinationLabel: string; destinationIds: string[]; nights: number; days: number; categoryIds: string[]; highlights: string[]; description: string; overview: string;
  image: string; gallery: string[]; activities: string[]; transport: string; stays: { city: string; nights: number; hotel: string }[]; faqs: { question: string; answer: string }[];
  itinerary: { title: string; details: string; meals?: string | null }[]; inclusions: string[]; exclusions: string[]; departureEveryDays: number; departurePhase: number; rating: number | null; reviewCount?: number;
  featured: boolean; sortOrder: number; status: string; basePrice: { b2cPerPerson: number; b2bPerPerson: number | null };
  seasonalPrices: { label: string; start: string; end: string; b2cPerPerson: number; b2bPerPerson: number | null }[];
  seoTitle?: string | null; seoDescription?: string | null; seoNoindex?: boolean;
}

const blank = (): PackageForm => ({ title: "", slug: "", destinationLabel: "", destinationIds: [], nights: 4, days: 5, categoryIds: [], highlights: [], description: "", overview: "", image: "", gallery: [], activities: [], transport: "", stays: [], faqs: [], itinerary: [{ title: "", details: "", meals: "Breakfast" }], inclusions: [], exclusions: [], departureEveryDays: 7, departurePhase: 0, rating: null, featured: false, sortOrder: 0, status: "DRAFT", basePrice: { b2cPerPerson: 0, b2bPerPerson: null }, seasonalPrices: [], seoTitle: "", seoDescription: "", seoNoindex: false });

function PackageEditor({ id }: { id: string }) {
  const creating = id === "new";
  const router = useRouter();
  const client = useQueryClient();
  const { can, toast } = useAdmin();
  const record = useQuery({ queryKey: ["admin-package", id], queryFn: () => adminApi<PackageForm>(`/admin/packages/${id}`), enabled: !creating });
  const categories = useQuery({ queryKey: ["category-options", "package"], queryFn: () => adminApi<{ id: string; name: string; parentId: string | null; active: boolean }[]>("/admin/category-options?scope=package") });
  const destinations = useQuery({ queryKey: ["options", "destinations"], queryFn: () => adminApi<{ value: string; label: string }[]>("/admin/resources/destinations/options") });
  const [form, setForm] = useState<PackageForm | null>(creating ? blank() : null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (record.data && !form) setForm(record.data); }, [record.data, form]);
  if (record.error) return <ErrorState error={record.error} onRetry={() => record.refetch()} />;
  if (!form) return <Spinner />;
  const set = (patch: Partial<PackageForm>) => setForm((current) => ({ ...current!, ...patch }));
  const writable = can("catalog.write");

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const body: Partial<typeof form> = { ...form }; delete body.id;
      const saved = await adminApi<PackageForm>(creating ? "/admin/packages" : `/admin/packages/${id}`, { method: creating ? "POST" : "PUT", body });
      toast("Package saved. The website will update shortly.");
      await client.invalidateQueries({ queryKey: ["admin-packages"] });
      if (creating) router.replace(`/admin/packages/${saved.id}`);
      else setForm(saved);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title={creating ? "New package" : form.title} back={{ href: "/admin/packages", label: "Packages" }} actions={!creating && form.status === "PUBLISHED" && <Button variant="outline" size="sm" asChild><Link href={`/packages/${form.slug}`} target="_blank"><ExternalLink /> View on site</Link></Button>} />
      <form onSubmit={(event) => { event.preventDefault(); void save(); }} className="space-y-6">
        <fieldset disabled={!writable} className="space-y-6">
          <Card title="Basics">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextBox label="Title" required value={form.title} onChange={(title) => set({ title, ...(creating && !form.slug ? {} : {}) })} />
              <TextBox label="URL slug" required value={form.slug} onChange={(slug) => set({ slug: slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })} placeholder="e.g. dubai-family-holiday" />
              <TextBox label="Destination label" required value={form.destinationLabel} onChange={(destinationLabel) => set({ destinationLabel })} placeholder="Shown on cards, e.g. Dubai" />
              <label className="block text-sm font-medium">Status<select aria-label="Status" value={form.status} onChange={(event) => set({ status: event.target.value })} className={cn(inputClass, "h-10")}>{["DRAFT", "PUBLISHED", "ARCHIVED"].map((status) => <option key={status} value={status}>{status[0] + status.slice(1).toLowerCase()}</option>)}</select></label>
              <TextBox label="Nights" type="number" min={1} value={form.nights} onChange={(value) => set({ nights: num(value), days: num(value) + 1 })} />
              <TextBox label="Days" type="number" min={1} value={form.days} onChange={(value) => set({ days: num(value) })} />
              {!creating && <p className="self-end text-sm text-ink-muted">Rating: <strong className="text-ink">{form.reviewCount ? `${form.rating} / 5 (${form.reviewCount})` : "no reviews yet"}</strong></p>}
              <TextBox label="Sort order" type="number" value={form.sortOrder} onChange={(value) => set({ sortOrder: num(value) })} />
              <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.featured} onChange={(event) => set({ featured: event.target.checked })} className="size-4 accent-[var(--brand)]" /> Featured</label>
            </div>
            <Field label="Categories" className="mt-4" help={<>Manage the list under <Link href="/admin/content/categories" className="font-semibold text-brand hover:underline">Categories</Link>. A subcategory also counts for its main category.</>}><div className="mt-2 flex flex-wrap gap-2">{categories.data?.length === 0 && <span className="text-sm text-ink-muted">No package categories yet.</span>}{categories.data?.map((category) => <label key={category.id} className={cn("flex items-center gap-2 rounded-md border border-line px-3 py-1.5 text-sm", category.parentId && "border-dashed", !category.active && "opacity-60")}><input type="checkbox" checked={form.categoryIds.includes(category.id)} onChange={(event) => set({ categoryIds: event.target.checked ? [...form.categoryIds, category.id] : form.categoryIds.filter((item) => item !== category.id) })} className="size-4 accent-[var(--brand)]" /> {category.parentId ? "↳ " : ""}{category.name}{category.active ? "" : " (off)"}</label>)}</div></Field>
            <Field label="Destinations" help="Linked destinations decide which listing pages show this package." className="mt-4"><div className="mt-2 flex max-h-48 flex-wrap gap-2 overflow-y-auto">{destinations.data?.map((option) => <label key={option.value} className="flex items-center gap-2 rounded-md border border-line px-3 py-1.5 text-sm"><input type="checkbox" checked={form.destinationIds.includes(option.value)} onChange={(event) => set({ destinationIds: event.target.checked ? [...form.destinationIds, option.value] : form.destinationIds.filter((item) => item !== option.value) })} className="size-4 accent-[var(--brand)]" /> {option.label}</label>)}</div></Field>
          </Card>
          <Card title="Description and images">
            <div className="grid gap-4">
              <TextAreaBox label="Short description" required value={form.description} onChange={(description) => set({ description })} rows={2} />
              <TextAreaBox label="Overview" required value={form.overview} onChange={(overview) => set({ overview })} rows={5} />
              <Field label="Highlights"><TagsInput value={form.highlights} onChange={(highlights) => set({ highlights })} /></Field>
              <Field label="Cover image"><ImageInput value={form.image} onChange={(image) => set({ image: image ?? "" })} /></Field>
              <Field label="Gallery"><ImagesInput value={form.gallery} onChange={(gallery) => set({ gallery })} /></Field>
            </div>
          </Card>
          <Card title="Day-wise itinerary">
            <Repeater items={form.itinerary} onChange={(itinerary) => set({ itinerary })} min={1} addLabel="Add day" blank={() => ({ title: "", details: "", meals: "Breakfast" })} render={(day, update, index) => (
              <div className="grid gap-3 pr-8 sm:grid-cols-[1fr_200px]">
                <TextBox label={`Day ${index + 1} title`} required value={day.title} onChange={(title) => update({ title })} />
                <TextBox label="Meals" value={day.meals} onChange={(meals) => update({ meals })} />
                <TextAreaBox label="Details" required value={day.details} onChange={(details) => update({ details })} className="sm:col-span-2" rows={2} />
              </div>
            )} />
          </Card>
          <Card title="Accommodation, activities and transport">
            <Repeater items={form.stays} onChange={(stays) => set({ stays })} addLabel="Add stay" blank={() => ({ city: "", nights: 1, hotel: "" })} render={(stay, update) => (
              <div className="grid gap-3 pr-8 sm:grid-cols-[1fr_100px_2fr]">
                <TextBox label="City" required value={stay.city} onChange={(city) => update({ city })} />
                <TextBox label="Nights" type="number" min={1} value={stay.nights} onChange={(value) => update({ nights: num(value) })} />
                <TextBox label="Hotel" required value={stay.hotel} onChange={(hotel) => update({ hotel })} placeholder="e.g. 4★ or similar" />
              </div>
            )} />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Activities"><TagsInput value={form.activities} onChange={(activities) => set({ activities })} /></Field>
              <TextAreaBox label="Transport" required value={form.transport} onChange={(transport) => set({ transport })} />
            </div>
          </Card>
          <Card title="Inclusions and exclusions">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Included"><TagsInput value={form.inclusions} onChange={(inclusions) => set({ inclusions })} /></Field>
              <Field label="Not included"><TagsInput value={form.exclusions} onChange={(exclusions) => set({ exclusions })} /></Field>
            </div>
          </Card>
          <Card title="Pricing and dates">
            <div className="grid gap-4 sm:grid-cols-4">
              <TextBox label="Price per person, B2C (₹)" type="number" min={0} required value={form.basePrice.b2cPerPerson} onChange={(value) => set({ basePrice: { ...form.basePrice, b2cPerPerson: num(value) } })} />
              <TextBox label="Price per person, B2B (₹)" type="number" min={0} value={form.basePrice.b2bPerPerson} onChange={(value) => set({ basePrice: { ...form.basePrice, b2bPerPerson: numOrNull(value) } })} />
              <TextBox label="Departure every (days)" type="number" min={1} value={form.departureEveryDays} onChange={(value) => set({ departureEveryDays: num(value) })} />
              <TextBox label="Schedule offset (days)" type="number" min={0} value={form.departurePhase} onChange={(value) => set({ departurePhase: num(value) })} />
            </div>
            <h3 className="mb-2 mt-5 text-sm font-bold">Seasonal prices</h3>
            <Repeater items={form.seasonalPrices} onChange={(seasonalPrices) => set({ seasonalPrices })} addLabel="Add season" blank={() => ({ label: "Peak season", start: "", end: "", b2cPerPerson: form.basePrice.b2cPerPerson, b2bPerPerson: null })} render={(season, update) => (
              <div className="grid gap-3 pr-8 sm:grid-cols-5">
                <TextBox label="Label" required value={season.label} onChange={(label) => update({ label })} />
                <TextBox label="From" type="date" required value={season.start} onChange={(start) => update({ start })} />
                <TextBox label="To" type="date" required value={season.end} onChange={(end) => update({ end })} />
                <TextBox label="B2C (₹)" type="number" min={0} value={season.b2cPerPerson} onChange={(value) => update({ b2cPerPerson: num(value) })} />
                <TextBox label="B2B (₹)" type="number" min={0} value={season.b2bPerPerson} onChange={(value) => update({ b2bPerPerson: numOrNull(value) })} />
              </div>
            )} />
          </Card>
          <Card title="FAQs">
            <Repeater items={form.faqs} onChange={(faqs) => set({ faqs })} addLabel="Add question" blank={() => ({ question: "", answer: "" })} render={(faq, update) => (
              <div className="grid gap-3 pr-8"><TextBox label="Question" required value={faq.question} onChange={(question) => update({ question })} /><TextAreaBox label="Answer" required value={faq.answer} onChange={(answer) => update({ answer })} rows={2} /></div>
            )} />
          </Card>
          <Card title="Search engines (SEO)"><SeoBlock value={form} onChange={(patch) => set(patch)} /></Card>
        </fieldset>
        {error && <p role="alert" className="rounded-md bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
        {writable && <div className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-surface/95 py-3 backdrop-blur"><Button variant="ghost" asChild><Link href="/admin/packages">Cancel</Link></Button><Button type="submit" disabled={saving}>{saving && <Loader2 className="animate-spin" />}Save package</Button></div>}
      </form>
    </>
  );
}

export default function PackagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <RequirePermission permission="catalog.read"><PackageEditor key={id} id={id} /></RequirePermission>;
}

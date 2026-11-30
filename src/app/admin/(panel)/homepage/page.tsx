"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { num, Repeater, TextAreaBox, TextBox } from "@/components/admin/editors";
import { Field, ImageInput, inputClass } from "@/components/admin/fields";
import { RequirePermission } from "@/components/admin/shell";
import { Card, ErrorState, PageHeader, Spinner, useAdmin } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/admin-api";

interface Section { key: string; label: string; title: string; enabled: boolean; sortOrder: number; content: Record<string, unknown> }
type Collection = { title: string; description: string; places: string; image: string; startingPrice: number; destination: string; href: string };
type India = { name: string; slug: string; image: string; description: string; bestTime: string; startingPrice: number };

type IconItem = { icon: string; title: string; description: string };

/** Must match SECTION_ICONS on the server. */
const ICONS: [string, string][] = [["experts", "Travel experts"], ["price", "Best price"], ["secure", "Secure / shield"], ["support", "24×7 support"], ["custom", "Customised"], ["planning", "Planning"], ["assistance", "Assistance"], ["map", "Map"], ["calendar", "Calendar"], ["star", "Star"], ["heart", "Heart"], ["globe", "Globe"]];
const NOTES: Record<string, string> = {
  trust: "Short promises shown in a strip under the hero.",
  why: "Reasons to book with you, with an optional photo.",
  destinations: "Shows destinations marked for the homepage. Edit them under Catalogue → Destinations.",
  blog: "Shows the latest published blog posts.",
  offers: "Shows active offers. Edit them under Website → Offers.",
  testimonials: "Shows active testimonials. Edit them under Website → Testimonials.",
  collections: "The international editorial mosaic.",
  india: "The “Discover Incredible India” cards.",
  packages: "Shows featured packages, with a filter chip for each main package category (Inventory → Categories).",
  newsletter: "The newsletter sign-up band.",
};

function SectionEditor({ section, onSaved }: { section: Section; onSaved: (sections: Section[]) => void }) {
  const { can, toast } = useAdmin();
  const [draft, setDraft] = useState(section);
  const [busy, setBusy] = useState(false);
  const content = draft.content as Record<string, unknown>;
  const setContent = (patch: Record<string, unknown>) => setDraft({ ...draft, content: { ...content, ...patch } });
  const save = async () => {
    setBusy(true);
    try {
      onSaved(await adminApi<Section[]>(`/admin/homepage/${section.key}`, { method: "PUT", body: { enabled: draft.enabled, title: draft.title, sortOrder: draft.sortOrder, content: draft.content } }));
      toast("Section saved. The homepage will update shortly.");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't save", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title={section.label} actions={can("cms.write") && <Button size="sm" onClick={save} disabled={busy}>{busy && <Loader2 className="animate-spin" />}Save</Button>}>
      <fieldset disabled={!can("cms.write")} className="space-y-4">
        <p className="text-sm text-ink-muted">{NOTES[section.key]}</p>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} className="size-4 accent-[var(--brand)]" /> Show on homepage</label>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextBox label="Heading" value={draft.title} onChange={(title) => setDraft({ ...draft, title })} />
          <TextAreaBox label="Intro text" value={String(content.description ?? "")} onChange={(description) => setContent({ description })} rows={2} />
        </div>
        {(section.key === "trust" || section.key === "why") && (
          <Repeater items={(content.items as IconItem[]) ?? []} onChange={(items) => setContent({ items })} addLabel="Add item" blank={() => ({ icon: "experts", title: "", description: "" })} render={(item, update) => (
            <div className="grid gap-3 pr-8 sm:grid-cols-[12rem_1fr]">
              <Field label="Icon"><select value={item.icon} onChange={(event) => update({ icon: event.target.value })} className={`${inputClass} h-10`}>{ICONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
              <TextBox label="Title" required value={item.title} onChange={(title) => update({ title })} />
              <TextAreaBox label="Description" required value={item.description} onChange={(description) => update({ description })} rows={2} className="sm:col-span-2" />
            </div>
          )} />
        )}
        {section.key === "why" && <Field label="Photo"><ImageInput value={(content.image as string | null) ?? null} onChange={(image) => setContent({ image })} /></Field>}
        {section.key === "newsletter" && <TextAreaBox label="Subtitle" value={String(content.subtitle ?? "")} onChange={(subtitle) => setContent({ subtitle })} rows={2} />}
        {section.key === "newsletter" && <Field label="Background photo (optional)"><ImageInput value={(content.image as string | null) ?? null} onChange={(image) => setContent({ image })} /></Field>}
        {section.key === "collections" && (
          <Repeater items={(content.items as Collection[]) ?? []} onChange={(items) => setContent({ items })} addLabel="Add collection" blank={() => ({ title: "", description: "", places: "", image: "", startingPrice: 0, destination: "", href: "/" })} render={(item, update) => (
            <div className="grid gap-3 pr-8 sm:grid-cols-2">
              <TextBox label="Title" required value={item.title} onChange={(title) => update({ title })} /><TextBox label="Places" required value={item.places} onChange={(places) => update({ places })} />
              <TextAreaBox label="Description" required value={item.description} onChange={(description) => update({ description })} rows={2} className="sm:col-span-2" />
              <TextBox label="Link" required value={item.href} onChange={(href) => update({ href })} /><TextBox label="From (₹)" type="number" min={0} value={item.startingPrice} onChange={(value) => update({ startingPrice: num(value) })} />
              <TextBox label="Destination name" required value={item.destination} onChange={(destination) => update({ destination })} />
              <Field label="Image" className="sm:col-span-2"><ImageInput value={item.image} onChange={(image) => update({ image: image ?? "" })} /></Field>
            </div>
          )} />
        )}
        {section.key === "india" && (
          <Repeater items={(content.items as India[]) ?? []} onChange={(items) => setContent({ items })} addLabel="Add card" blank={() => ({ name: "", slug: "", image: "", description: "", bestTime: "", startingPrice: 0 })} render={(item, update) => (
            <div className="grid gap-3 pr-8 sm:grid-cols-2">
              <TextBox label="Name" required value={item.name} onChange={(name) => update({ name })} /><TextBox label="Destination slug" required value={item.slug} onChange={(slug) => update({ slug })} />
              <TextAreaBox label="Description" required value={item.description} onChange={(description) => update({ description })} rows={2} className="sm:col-span-2" />
              <TextBox label="Best time" required value={item.bestTime} onChange={(bestTime) => update({ bestTime })} /><TextBox label="From (₹)" type="number" min={0} value={item.startingPrice} onChange={(value) => update({ startingPrice: num(value) })} />
              <Field label="Image" className="sm:col-span-2"><ImageInput value={item.image} onChange={(image) => update({ image: image ?? "" })} /></Field>
            </div>
          )} />
        )}
      </fieldset>
    </Card>
  );
}

function Homepage() {
  const client = useQueryClient();
  const { data, error, refetch } = useQuery({ queryKey: ["admin-homepage"], queryFn: () => adminApi<Section[]>("/admin/homepage") });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Spinner />;
  return (
    <>
      <PageHeader title="Homepage" description={<>The hero banner is managed under <Link href="/admin/content/banners" className="font-semibold text-brand hover:underline">Banners</Link>. The design stays the same; only content changes.</>} actions={<Button variant="outline" size="sm" asChild><Link href="/" target="_blank">View homepage ↗</Link></Button>} />
      <div className="space-y-6">{data.map((section) => <SectionEditor key={`${section.key}:${JSON.stringify(section.content).length}:${section.enabled}`} section={section} onSaved={(sections) => client.setQueryData(["admin-homepage"], sections)} />)}</div>
    </>
  );
}

export default function HomepagePage() {
  return <RequirePermission permission="cms.read"><Homepage /></RequirePermission>;
}

"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { adminApi, qs, type Paged } from "@/lib/admin-api";
import { cn } from "@/lib/utils";
import { Field, ImageInput, ImagesInput, inputClass, RelationSelect, SectionsInput, TagsInput, type Section } from "./fields";
import { SeoFields, type SeoValues } from "./seo-fields";
import { ActionDialog, Badge, DataTable, ErrorState, FilterSelect, humanize, PageHeader, Pagination, SearchBox, Spinner, Toolbar, useAdmin, useListState, type Column } from "./ui";

export interface FieldDef {
  name: string;
  label: string;
  type: "text" | "slug" | "textarea" | "number" | "boolean" | "select" | "date" | "image" | "images" | "tags" | "json" | "sections" | "relation";
  required?: boolean;
  options?: string[];
  relation?: { resource: string };
  min?: number;
  max?: number;
  integer?: boolean;
  help?: string;
  list?: boolean;
  createOnly?: boolean;
  readOnly?: boolean;
}

export interface ResourceMeta {
  key: string;
  label: string;
  singular: string;
  group: string;
  fields: FieldDef[];
  labelField: string;
  defaultSort: { field: string; dir: "asc" | "desc" };
  archive?: { field: string; value: string | boolean };
  seo?: boolean;
  public?: boolean;
  nested?: { relation: string; fields: FieldDef[] };
  canWrite: boolean;
}

type Row = Record<string, unknown> & { id: string };

export function useResourceMeta(key: string) {
  const query = useQuery({ queryKey: ["resource-meta"], queryFn: () => adminApi<ResourceMeta[]>("/admin/resources"), staleTime: 300_000 });
  return { ...query, meta: query.data?.find((item) => item.key === key) };
}

/** Related modules shown as tabs above a list (e.g. countries, states, cities). */
const FAMILIES: string[][] = [["countries", "states", "cities"], ["blogs", "blog-categories"], ["vehicles", "vehicle-categories"]];

function RelationLabel({ resource, id }: { resource: string; id: unknown }) {
  const { data } = useQuery({ queryKey: ["options", resource], queryFn: () => adminApi<{ value: string; label: string }[]>(`/admin/resources/${resource}/options`), staleTime: 60_000 });
  return <>{data?.find((option) => option.value === id)?.label ?? "—"}</>;
}

function cell(field: FieldDef, value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (field.type === "boolean") return value ? "Yes" : "No";
  if (field.type === "select" && ["status", "region"].includes(field.name)) return <Badge>{String(value)}</Badge>;
  if (field.type === "relation" && field.relation) return <RelationLabel resource={field.relation.resource} id={value} />;
  if (field.type === "number" && /price|amount/i.test(field.name)) return `₹${Number(value).toLocaleString("en-IN")}`;
  return String(value);
}

export function ResourceList({ resourceKey }: { resourceKey: string }) {
  const { meta, isLoading: metaLoading, error: metaError } = useResourceMeta(resourceKey);
  const list = useListState({ sort: meta?.defaultSort.field, dir: meta?.defaultSort.dir });
  const client = useQueryClient();
  const { toast } = useAdmin();
  const [removing, setRemoving] = useState<Row | null>(null);
  const params = { ...list.params, sort: list.sort.field === "createdAt" && meta ? meta.defaultSort.field : list.sort.field, ...Object.fromEntries(Object.entries(list.filters).map(([key, value]) => [`filter.${key}`, value])) };
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["resource", resourceKey, params], queryFn: () => adminApi<Paged<Row>>(`/admin/resources/${resourceKey}${qs(params)}`), enabled: !!meta });

  if (metaError) return <ErrorState error={metaError} />;
  if (metaLoading) return <Spinner />;
  if (!meta) return <ErrorState error={new Error("You don't have access to this section.")} />;

  const family = FAMILIES.find((keys) => keys.includes(resourceKey));
  const listFields = meta.fields.filter((field) => field.list);
  const filterFields = meta.fields.filter((field) => field.list && (field.type === "select" || field.type === "boolean"));
  const columns: Column<Row>[] = [
    ...listFields.map((field) => ({ key: field.name, label: field.label, sortable: !["relation", "tags", "images"].includes(field.type), render: (row: Row) => cell(field, row[field.name]) })),
    ...(meta.canWrite ? [{ key: "actions", label: "", className: "w-12 text-right", render: (row: Row) => <button type="button" onClick={() => setRemoving(row)} aria-label={`${meta.archive ? "Archive" : "Delete"} ${String(row[meta.labelField])}`} className="text-ink-muted hover:text-danger"><Trash2 className="size-4" /></button> }] : []),
  ];

  const remove = async () => {
    if (!removing) return;
    try {
      const result = await adminApi<{ archived: boolean }>(`/admin/resources/${resourceKey}/${removing.id}`, { method: "DELETE" });
      toast(result.archived ? `${meta.singular} archived` : `${meta.singular} deleted`);
      setRemoving(null);
      await client.invalidateQueries({ queryKey: ["resource", resourceKey] });
      await client.invalidateQueries({ queryKey: ["options", resourceKey] });
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't remove it", "error");
    }
  };

  return (
    <>
      <PageHeader title={meta.label} description={meta.public ? "Changes appear on the website within seconds." : undefined} actions={meta.canWrite && <Button asChild><Link href={`/admin/content/${resourceKey}/new`}><Plus /> New {lowerNoun(meta.singular)}</Link></Button>} />
      {family && (
        <div className="mb-4 flex gap-1 border-b border-line">
          {family.map((key) => <Link key={key} href={`/admin/content/${key}`} className={cn("-mb-px border-b-2 px-3 py-2 text-sm font-semibold", key === resourceKey ? "border-accent text-brand" : "border-transparent text-ink-muted hover:text-ink")}>{humanize(key)}</Link>)}
        </div>
      )}
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder={`Search ${meta.label.toLowerCase()}`} />
        {filterFields.map((field) => <FilterSelect key={field.name} label={field.label} value={list.filters[field.name] ?? ""} onChange={(value) => list.setFilter(field.name, value)} options={field.type === "boolean" ? [{ value: "true", label: "Yes" }, { value: "false", label: "No" }] : field.options ?? []} />)}
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} sort={list.sort} onSort={list.toggleSort} rowKey={(row) => row.id} rowHref={(row) => `/admin/content/${resourceKey}/${encodeURIComponent(row.id)}`} empty={list.q ? "No matches." : `No ${meta.label.toLowerCase()} yet.`} />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
      <ActionDialog open={!!removing} onOpenChange={(open) => !open && setRemoving(null)} title={`${meta.archive ? "Archive" : "Delete"} ${lowerNoun(meta.singular)}?`} description={meta.archive ? "It will be hidden from the website but kept for records. You can restore it by editing its status." : "This can't be undone."}>
        <p className="text-sm font-semibold">{removing ? String(removing[meta.labelField]) : ""}</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setRemoving(null)}>Cancel</Button><Button variant="primary" className="bg-danger hover:bg-danger/90" onClick={remove}>{meta.archive ? "Archive" : "Delete"}</Button></div>
      </ActionDialog>
    </>
  );
}

/** Lower-cases a noun for mid-sentence use, keeping acronyms such as FAQ. */
const lowerNoun = (noun: string) => (/^[A-Z]{2,}\b/.test(noun) ? noun : noun.toLowerCase());

function defaultValue(field: FieldDef) {
  if (field.type === "boolean") return field.name === "active" || field.name === "enabled";
  if (["images", "tags", "sections"].includes(field.type)) return [];
  if (field.type === "json") return {};
  if (field.type === "select" && field.required) return field.options?.[0] ?? "";
  return "";
}

export function FieldControl({ field, value, onChange, disabled }: { field: FieldDef; value: unknown; onChange: (value: unknown) => void; disabled?: boolean }) {
  switch (field.type) {
    case "textarea":
      return <textarea aria-label={field.label} value={(value as string) ?? ""} onChange={(event) => onChange(event.target.value)} rows={5} disabled={disabled} className={cn(inputClass, "py-2")} />;
    case "number":
      return <input aria-label={field.label} type="number" value={value === null || value === undefined ? "" : String(value)} min={field.min} max={field.max} step={field.integer ? 1 : "any"} onChange={(event) => onChange(event.target.value === "" ? "" : Number(event.target.value))} disabled={disabled} className={cn(inputClass, "h-10")} />;
    case "boolean":
      return <label className="mt-2 flex items-center gap-2 text-sm"><input aria-label={field.label} type="checkbox" checked={!!value} onChange={(event) => onChange(event.target.checked)} disabled={disabled} className="size-4 accent-[var(--brand)]" /> Yes</label>;
    case "select":
      return <select aria-label={field.label} value={(value as string) ?? ""} onChange={(event) => onChange(event.target.value || null)} disabled={disabled} className={cn(inputClass, "h-10")}>{!field.required && <option value="">None</option>}{field.options?.map((option) => <option key={option} value={option}>{["status", "region", "party", "scope", "type"].includes(field.name) ? humanize(option) : option}</option>)}</select>;
    case "date":
      return <input aria-label={field.label} type="date" value={(value as string) ?? ""} onChange={(event) => onChange(event.target.value)} disabled={disabled} className={cn(inputClass, "h-10")} />;
    case "image":
      return <ImageInput value={value as string | null} onChange={onChange} />;
    case "images":
      return <ImagesInput value={(value as string[]) ?? []} onChange={onChange} />;
    case "tags":
      if (field.options) {
        const picked = (value as string[]) ?? [];
        return <div className="mt-2 flex flex-wrap gap-2">{field.options.map((option) => <label key={option} className="flex items-center gap-2 rounded-md border border-line px-3 py-1.5 text-sm"><input type="checkbox" checked={picked.includes(option)} disabled={disabled} onChange={(event) => onChange(event.target.checked ? [...picked, option] : picked.filter((item) => item !== option))} className="size-4 accent-[var(--brand)]" /> {humanize(option)}</label>)}</div>;
      }
      return <TagsInput value={(value as string[]) ?? []} onChange={onChange} />;
    case "sections":
      return <SectionsInput value={(value as Section[]) ?? []} onChange={onChange} />;
    case "relation":
      return <RelationSelect resource={field.relation!.resource} value={value as string | null} onChange={onChange} required={field.required} />;
    case "json":
      return <textarea aria-label={field.label} value={JSON.stringify(value ?? {}, null, 2)} onChange={(event) => { try { onChange(JSON.parse(event.target.value)); } catch { /* keep typing */ } }} rows={6} className={cn(inputClass, "py-2 font-mono text-xs")} />;
    default:
      return <input aria-label={field.label} value={(value as string) ?? ""} onChange={(event) => onChange(field.type === "slug" ? event.target.value.toLowerCase().replace(/\s+/g, "-") : event.target.value)} disabled={disabled} className={cn(inputClass, "h-10")} maxLength={field.max} />;
  }
}

const WIDE: FieldDef["type"][] = ["textarea", "images", "tags", "sections", "json", "image"];

export function ResourceForm({ resourceKey, id }: { resourceKey: string; id: string }) {
  const creating = id === "new";
  const router = useRouter();
  const client = useQueryClient();
  const { toast } = useAdmin();
  const { meta, isLoading: metaLoading } = useResourceMeta(resourceKey);
  const record = useQuery({ queryKey: ["resource", resourceKey, "one", id], queryFn: () => adminApi<Row>(`/admin/resources/${resourceKey}/${encodeURIComponent(id)}`), enabled: !creating && !!meta });
  const [values, setValues] = useState<Record<string, unknown> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!meta || values) return;
    const allFields = [...meta.fields, ...(meta.nested?.fields ?? [])];
    if (creating) setValues({ ...Object.fromEntries(allFields.map((field) => [field.name, defaultValue(field)])), ...(meta.seo ? { seoTitle: "", seoDescription: "", seoNoindex: false } : {}) });
    else if (record.data) setValues(record.data);
  }, [meta, record.data, creating, values]);

  if (metaLoading || (!creating && record.isLoading) || (meta && !values)) return <Spinner />;
  if (!meta) return <ErrorState error={new Error("You don't have access to this section.")} />;
  if (record.error) return <ErrorState error={record.error} onRetry={() => record.refetch()} />;

  const set = (name: string, value: unknown) => setValues((current) => ({ ...current, [name]: value }));
  const title = creating ? `New ${lowerNoun(meta.singular)}` : String(values![meta.labelField] ?? meta.singular);

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const body = { ...values } as Record<string, unknown>;
      delete body.id;
      for (const field of [...meta.fields, ...(meta.nested?.fields ?? [])]) {
        if (field.readOnly) delete body[field.name];
        else if (body[field.name] === "" && field.type !== "text" && field.type !== "textarea") body[field.name] = null;
      }
      const saved = await adminApi<Row>(creating ? `/admin/resources/${resourceKey}` : `/admin/resources/${resourceKey}/${encodeURIComponent(id)}`, { method: creating ? "POST" : "PUT", body });
      toast(`${meta.singular} saved${meta.public ? ". The website will update shortly." : ""}`);
      await client.invalidateQueries({ queryKey: ["resource", resourceKey] });
      await client.invalidateQueries({ queryKey: ["options", resourceKey] });
      if (creating) router.replace(`/admin/content/${resourceKey}/${encodeURIComponent(saved.id)}`);
      else setValues(saved);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  const renderField = (field: FieldDef) => (
    <Field key={field.name} label={`${field.label}${field.required ? "" : " (optional)"}`} help={field.help} className={WIDE.includes(field.type) ? "sm:col-span-2" : undefined}>
      <FieldControl field={field} value={values![field.name]} onChange={(value) => set(field.name, value)} disabled={!meta.canWrite || field.readOnly || (!creating && field.createOnly)} />
    </Field>
  );

  return (
    <>
      <PageHeader title={title} back={{ href: `/admin/content/${resourceKey}`, label: meta.label }} />
      <form onSubmit={(event) => { event.preventDefault(); void save(); }} className="space-y-6">
        <section className="rounded-lg bg-canvas p-5 shadow-card"><div className="grid gap-5 sm:grid-cols-2">{meta.fields.filter((field) => !(creating && field.readOnly)).map(renderField)}</div></section>
        {meta.nested && <section className="rounded-lg bg-canvas p-5 shadow-card"><h2 className="mb-4 text-base font-bold">Pricing</h2><div className="grid gap-5 sm:grid-cols-2">{meta.nested.fields.map(renderField)}</div></section>}
        {meta.seo && (
          <section className="rounded-lg bg-canvas p-5 shadow-card">
            <h2 className="mb-4 text-base font-bold">Search engines (SEO)</h2>
            <SeoFields value={values! as SeoValues} onChange={(patch) => setValues((current) => ({ ...current!, ...patch }))} />
          </section>
        )}
        {error && <p role="alert" className="rounded-md bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
        {meta.canWrite && <div className="sticky bottom-0 flex justify-end gap-2 border-t border-line bg-surface/95 py-3 backdrop-blur"><Button variant="ghost" asChild><Link href={`/admin/content/${resourceKey}`}>Cancel</Link></Button><Button type="submit" disabled={saving}>{saving && <Loader2 className="animate-spin" />}Save</Button></div>}
      </form>
    </>
  );
}

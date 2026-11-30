"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { adminApi, qs, type Paged } from "@/lib/admin-api";
import { cn } from "@/lib/utils";
import { ActionDialog, useAdmin } from "./ui";

export const inputClass = "mt-1.5 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-brand disabled:bg-surface";

export function Field({ label, error, help, children, className }: { label: string; error?: string; help?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <span className="block text-sm font-medium">{label}</span>
      {children}
      {error ? <p role="alert" className="mt-1 text-xs font-medium text-danger">{error}</p> : help ? <p className="mt-1 text-xs text-ink-muted">{help}</p> : null}
    </div>
  );
}

export interface MediaAsset {
  id: string;
  url: string;
  fileName: string;
  alt: string;
  sizeBytes: number;
  createdAt: string;
}

/** Uploads one file to the media library. */
export async function uploadImage(file: File) {
  const form = new FormData();
  form.append("file", file);
  return adminApi<MediaAsset>("/admin/media", { method: "POST", body: form });
}

function MediaLibraryDialog({ open, onOpenChange, onPick, multiple }: { open: boolean; onOpenChange: (open: boolean) => void; onPick: (urls: string[]) => void; multiple?: boolean }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const { data, isLoading } = useQuery({ queryKey: ["media", q], queryFn: () => adminApi<Paged<MediaAsset>>(`/admin/media${qs({ q, pageSize: 60 })}`), enabled: open });
  const toggle = (url: string) => setPicked((current) => (multiple ? (current.includes(url) ? current.filter((item) => item !== url) : [...current, url]) : [url]));
  return (
    <ActionDialog open={open} onOpenChange={(value) => { onOpenChange(value); if (!value) setPicked([]); }} title="Media library" description="Choose from images already uploaded.">
      <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search by file name or alt text" className={cn(inputClass, "mt-0 h-10")} />
      <div className="mt-4 grid max-h-[50vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
        {isLoading && <p className="col-span-full py-8 text-center text-sm text-ink-muted">Loading…</p>}
        {data?.items.length === 0 && <p className="col-span-full py-8 text-center text-sm text-ink-muted">No images yet. Upload one from the form.</p>}
        {data?.items.map((asset) => (
          <button key={asset.id} type="button" onClick={() => toggle(asset.url)} aria-pressed={picked.includes(asset.url)} className={cn("relative aspect-square overflow-hidden rounded-md border-2", picked.includes(asset.url) ? "border-brand" : "border-transparent")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- library thumbnails come from the API host */}
            <img src={asset.url} alt={asset.alt || asset.fileName} className="size-full object-cover" />
          </button>
        ))}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button disabled={!picked.length} onClick={() => { onPick(picked); onOpenChange(false); setPicked([]); }}>Use {picked.length > 1 ? `${picked.length} images` : "image"}</Button>
      </div>
    </ActionDialog>
  );
}

function useUploader(onUploaded: (urls: string[]) => void) {
  const { toast, can, upload } = useAdmin();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const handle = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const assets = [];
      for (const file of Array.from(files)) assets.push(await (upload ?? uploadImage)(file));
      onUploaded(assets.map((asset) => asset.url));
      await client.invalidateQueries({ queryKey: ["media"] });
    } catch (error) {
      toast(error instanceof Error ? error.message : "Upload failed", "error");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  return { busy, input, handle, canUpload: !!upload || can("media.write") };
}

function Thumb({ url, onRemove, children }: { url: string; onRemove?: () => void; children?: ReactNode }) {
  return (
    <div className="group relative aspect-[4/3] overflow-hidden rounded-md bg-surface">
      {/* eslint-disable-next-line @next/next/no-img-element -- previews may be local paths or API uploads */}
      <img src={url} alt="" className="size-full object-cover" />
      <div className="absolute inset-x-1 top-1 flex justify-end gap-1">{children}{onRemove && <button type="button" onClick={onRemove} aria-label="Remove image" className="grid size-7 place-items-center rounded-md bg-canvas/90 text-danger"><X className="size-4" /></button>}</div>
    </div>
  );
}

export function ImageInput({ value, onChange }: { value: string | null | undefined; onChange: (value: string | null) => void }) {
  const { library } = useAdmin();
  const [libraryOpen, setLibrary] = useState(false);
  const uploader = useUploader((urls) => onChange(urls[0]));
  return (
    <div className="mt-1.5">
      {value ? <div className="max-w-xs"><Thumb url={value} onRemove={() => onChange(null)} /></div> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        {uploader.canUpload && <Button type="button" variant="outline" size="sm" disabled={uploader.busy} onClick={() => uploader.input.current?.click()}>{uploader.busy ? <Loader2 className="animate-spin" /> : <Upload />}{value ? "Replace" : "Upload"}</Button>}
        {library !== false && <Button type="button" variant="ghost" size="sm" onClick={() => setLibrary(true)}><ImagePlus /> From library</Button>}
      </div>
      <input ref={uploader.input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => uploader.handle(event.target.files)} aria-label="Upload image" />
      <MediaLibraryDialog open={libraryOpen} onOpenChange={setLibrary} onPick={(urls) => onChange(urls[0])} />
    </div>
  );
}

export function ImagesInput({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const { library } = useAdmin();
  const [libraryOpen, setLibrary] = useState(false);
  const uploader = useUploader((urls) => onChange([...value, ...urls]));
  const move = (index: number, direction: -1 | 1) => {
    const next = [...value];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    onChange(next);
  };
  return (
    <div className="mt-1.5">
      {value.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {value.map((url, index) => (
            <Thumb key={url + index} url={url} onRemove={() => onChange(value.filter((_, position) => position !== index))}>
              {index > 0 && <button type="button" onClick={() => move(index, -1)} aria-label="Move earlier" className="grid size-7 place-items-center rounded-md bg-canvas/90 text-brand"><ArrowUp className="size-4 -rotate-90" /></button>}
            </Thumb>
          ))}
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {uploader.canUpload && <Button type="button" variant="outline" size="sm" disabled={uploader.busy} onClick={() => uploader.input.current?.click()}>{uploader.busy ? <Loader2 className="animate-spin" /> : <Upload />}Upload</Button>}
        {library !== false && <Button type="button" variant="ghost" size="sm" onClick={() => setLibrary(true)}><ImagePlus /> From library</Button>}
      </div>
      <input ref={uploader.input} type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => uploader.handle(event.target.files)} aria-label="Upload images" />
      <MediaLibraryDialog open={libraryOpen} multiple onOpenChange={setLibrary} onPick={(urls) => onChange([...value, ...urls])} />
    </div>
  );
}

/** A list of short strings: highlights, inclusions, features. Enter adds an item. */
export function TagsInput({ value, onChange, placeholder = "Type and press Enter" }: { value: string[]; onChange: (value: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const text = draft.trim();
    if (text && !value.includes(text)) onChange([...value, text]);
    setDraft("");
  };
  return (
    <div className="mt-1.5">
      {value.length > 0 && (
        <ul className="mb-2 space-y-1">
          {value.map((item, index) => (
            <li key={item + index} className="flex items-center gap-2 rounded-md bg-surface px-3 py-1.5 text-sm">
              <span className="min-w-0 flex-1">{item}</span>
              {index > 0 && <button type="button" onClick={() => { const next = [...value]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; onChange(next); }} aria-label={`Move ${item} up`} className="text-ink-muted hover:text-brand"><ArrowUp className="size-3.5" /></button>}
              {index < value.length - 1 && <button type="button" onClick={() => { const next = [...value]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; onChange(next); }} aria-label={`Move ${item} down`} className="text-ink-muted hover:text-brand"><ArrowDown className="size-3.5" /></button>}
              <button type="button" onClick={() => onChange(value.filter((_, position) => position !== index))} aria-label={`Remove ${item}`} className="text-ink-muted hover:text-danger"><X className="size-4" /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} placeholder={placeholder} className={cn(inputClass, "mt-0 h-10")} />
        <Button type="button" variant="outline" size="sm" className="h-10" onClick={add}><Plus /> Add</Button>
      </div>
    </div>
  );
}

export interface Section {
  heading?: string;
  paragraphs: string[];
}

/** Page/article body: sections with an optional heading and paragraphs (blank line separates paragraphs). */
export function SectionsInput({ value, onChange }: { value: Section[]; onChange: (value: Section[]) => void }) {
  const update = (index: number, patch: Partial<Section>) => onChange(value.map((section, position) => (position === index ? { ...section, ...patch } : section)));
  return (
    <div className="mt-1.5 space-y-3">
      {value.map((section, index) => (
        <div key={index} className="rounded-md border border-line p-3">
          <div className="flex items-center gap-2">
            <input value={section.heading ?? ""} onChange={(event) => update(index, { heading: event.target.value || undefined })} placeholder="Section heading (optional)" className={cn(inputClass, "mt-0 h-10 font-semibold")} aria-label={`Section ${index + 1} heading`} />
            <button type="button" onClick={() => onChange(value.filter((_, position) => position !== index))} aria-label={`Remove section ${index + 1}`} className="grid size-10 shrink-0 place-items-center rounded-md text-ink-muted hover:text-danger"><Trash2 className="size-4" /></button>
          </div>
          <textarea value={section.paragraphs.join("\n\n")} onChange={(event) => update(index, { paragraphs: event.target.value.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean) })} rows={5} placeholder="Write the text. Leave a blank line between paragraphs." className={cn(inputClass, "py-2")} aria-label={`Section ${index + 1} text`} />
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, { paragraphs: [] }])}><Plus /> Add section</Button>
    </div>
  );
}

export function RelationSelect({ resource, value, onChange, required }: { resource: string; value: string | null | undefined; onChange: (value: string | null) => void; required?: boolean }) {
  const { data, isLoading } = useQuery({ queryKey: ["options", resource], queryFn: () => adminApi<{ value: string; label: string }[]>(`/admin/resources/${resource}/options`), staleTime: 60_000 });
  return (
    <select value={value ?? ""} onChange={(event) => onChange(event.target.value || null)} className={cn(inputClass, "h-10")} disabled={isLoading}>
      <option value="">{isLoading ? "Loading…" : required ? "Choose…" : "None"}</option>
      {data?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}

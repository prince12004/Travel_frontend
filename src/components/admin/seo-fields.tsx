"use client";

import { cn } from "@/lib/utils";
import { Field, ImageInput, inputClass, TagsInput } from "./fields";

export interface SeoValues {
  seoTitle?: string | null; seoDescription?: string | null; seoNoindex?: boolean; seoNofollow?: boolean;
  seoKeywords?: string[]; seoImage?: string | null; seoCanonical?: string | null; seoSchema?: string | null;
}

const validJson = (value: string) => { try { const parsed = JSON.parse(value); return typeof parsed === "object" && parsed !== null; } catch { return false; } };

/** Search engine and social sharing settings, shared by every editor that has them. */
export function SeoFields({ value, onChange }: { value: SeoValues; onChange: (patch: SeoValues) => void }) {
  const schemaError = value.seoSchema && !validJson(value.seoSchema) ? "Not valid JSON yet" : undefined;
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="SEO title (optional)" help="Shown in Google results. Defaults to the page title."><input value={value.seoTitle ?? ""} onChange={(event) => onChange({ seoTitle: event.target.value })} maxLength={120} className={cn(inputClass, "h-10")} /></Field>
      <Field label="Search engines">
        <div className="mt-2 flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={!!value.seoNoindex} onChange={(event) => onChange({ seoNoindex: event.target.checked })} className="size-4 accent-[var(--brand)]" /> Hide from search (noindex)</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={!!value.seoNofollow} onChange={(event) => onChange({ seoNofollow: event.target.checked })} className="size-4 accent-[var(--brand)]" /> Don&apos;t follow links (nofollow)</label>
        </div>
      </Field>
      <Field label="Meta description (optional)" className="sm:col-span-2"><textarea value={value.seoDescription ?? ""} onChange={(event) => onChange({ seoDescription: event.target.value })} maxLength={320} rows={3} className={cn(inputClass, "py-2")} /></Field>
      <Field label="Keywords (optional)" className="sm:col-span-2"><TagsInput value={value.seoKeywords ?? []} onChange={(seoKeywords) => onChange({ seoKeywords: seoKeywords.slice(0, 20) })} /></Field>
      <Field label="Canonical URL (optional)" help="Only if this content also lives at another address."><input value={value.seoCanonical ?? ""} onChange={(event) => onChange({ seoCanonical: event.target.value })} placeholder="https://" maxLength={500} className={cn(inputClass, "h-10")} /></Field>
      <Field label="Social sharing image (optional)" help="Used when the page is shared on WhatsApp, Facebook or X. Defaults to the main photo."><ImageInput value={value.seoImage ?? null} onChange={(seoImage) => onChange({ seoImage })} /></Field>
      <Field label="Extra structured data (optional)" error={schemaError} help="Advanced: a JSON-LD object added to the page, e.g. FAQPage or Event." className="sm:col-span-2"><textarea value={value.seoSchema ?? ""} onChange={(event) => onChange({ seoSchema: event.target.value })} rows={5} maxLength={10000} spellCheck={false} className={cn(inputClass, "py-2 font-mono text-xs")} placeholder='{"@context": "https://schema.org", "@type": "FAQPage", ...}' /></Field>
    </div>
  );
}

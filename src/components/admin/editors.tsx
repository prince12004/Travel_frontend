"use client";

import { Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SeoFields, type SeoValues } from "./seo-fields";
import { inputClass } from "./fields";

/** Repeating group of fields (itinerary days, stays, FAQs, seasons, rooms). */
export function Repeater<T>({ items, onChange, blank, render, addLabel, min = 0 }: { items: T[]; onChange: (items: T[]) => void; blank: () => T; render: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode; addLabel: string; min?: number }) {
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="relative rounded-md border border-line p-4">
          {items.length > min && <button type="button" onClick={() => onChange(items.filter((_, position) => position !== index))} aria-label={`Remove item ${index + 1}`} className="absolute right-2 top-2 grid size-8 place-items-center rounded-md text-ink-muted hover:text-danger"><Trash2 className="size-4" /></button>}
          {render(item, (patch) => onChange(items.map((current, position) => (position === index ? { ...current, ...patch } : current))), index)}
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, blank()])}><Plus /> {addLabel}</Button>
    </div>
  );
}

export function TextBox({ label, value, onChange, required, type = "text", className, ...props }: { label: string; value: string | number | null | undefined; onChange: (value: string) => void; required?: boolean; type?: string; className?: string; min?: number | string; max?: number | string; step?: number | string; placeholder?: string }) {
  return (
    <label className={cn("block text-sm font-medium", className)}>
      {label}
      <input type={type} value={value ?? ""} required={required} onChange={(event) => onChange(event.target.value)} className={cn(inputClass, "h-10")} {...props} />
    </label>
  );
}

export function TextAreaBox({ label, value, onChange, rows = 3, className, required }: { label: string; value: string | null | undefined; onChange: (value: string) => void; rows?: number; className?: string; required?: boolean }) {
  return (
    <label className={cn("block text-sm font-medium", className)}>
      {label}
      <textarea value={value ?? ""} required={required} rows={rows} onChange={(event) => onChange(event.target.value)} className={cn(inputClass, "py-2")} />
    </label>
  );
}

/** SEO settings for the package and stay editors. */
export function SeoBlock({ value, onChange }: { value: SeoValues; onChange: (patch: SeoValues) => void }) {
  return <SeoFields value={value} onChange={onChange} />;
}

export const num = (value: string) => (value === "" ? 0 : Number(value));
export const numOrNull = (value: string) => (value === "" ? null : Number(value));

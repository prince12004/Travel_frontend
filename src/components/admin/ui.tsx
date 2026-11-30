"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Loader2, Search, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { adminApi } from "@/lib/admin-api";
import { cn, formatInr } from "@/lib/utils";

/* ---------- Context: who's signed in, what they can do, and toasts ---------- */

export interface AdminMe {
  id: string;
  name: string;
  email: string;
  roles: { key: string; name: string }[];
  permissions: string[];
}

export type ApiCall = <T>(path: string, init?: { method?: string; body?: unknown }) => Promise<T>;

/**
 * Shared by the admin panel and the partner portals. The portals pass their
 * own `api` and `upload` (partner session, partner endpoints) and turn off the
 * staff media library.
 */
interface AdminContextValue {
  me: AdminMe;
  can: (...permissions: string[]) => boolean;
  toast: (message: string, tone?: "success" | "error") => void;
  api?: ApiCall;
  upload?: (file: File) => Promise<{ url: string }>;
  library?: boolean;
}

export const AdminContext = createContext<AdminContextValue | null>(null);

/** The API caller for the current panel (admin by default). */
export function useApi(): ApiCall {
  return useAdmin().api ?? adminApi;
}

export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin must be used inside the admin shell");
  return value;
}

export function useToasts() {
  const [toasts, setToasts] = useState<{ id: number; message: string; tone: "success" | "error" }[]>([]);
  const toast = useCallback((message: string, tone: "success" | "error" = "success") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, message, tone }]);
    setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), tone === "error" ? 6000 : 3500);
  }, []);
  const view = (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-[80] flex flex-col items-center gap-2">
      {toasts.map((item) => (
        <div key={item.id} role={item.tone === "error" ? "alert" : "status"} className={cn("pointer-events-auto max-w-md rounded-md px-4 py-3 text-sm shadow-panel", item.tone === "error" ? "bg-danger text-on-dark" : "bg-brand-deep text-on-dark")}>{item.message}</div>
      ))}
    </div>
  );
  return { toast, view };
}

/* ---------- Formatting ---------- */

export const money = (value: number | null | undefined) => (value === null || value === undefined ? "—" : formatInr(value));
export const when = (value: string | Date | null | undefined, withTime = false) => {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}) });
};
export const humanize = (value: string) => value.replace(/[_.-]+/g, " ").toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());

/* ---------- Layout pieces ---------- */

export function PageHeader({ title, description, actions, back }: { title: string; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6">
      {back && <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><ChevronLeft className="size-4" /> {back.label}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-semibold leading-tight">{title}</h1>
          {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-lg bg-canvas p-5 shadow-card", className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-base font-bold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({ label, value, hint, href }: { label: string; value: ReactNode; hint?: ReactNode; href?: string }) {
  const body = (
    <>
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </>
  );
  const classes = "block rounded-lg bg-canvas p-4 shadow-card";
  return href ? <Link href={href} className={cn(classes, "transition-colors hover:ring-1 hover:ring-brand")}>{body}</Link> : <div className={classes}>{body}</div>;
}

const tones: Record<string, string> = {
  neutral: "bg-surface text-ink-muted",
  info: "bg-brand-soft text-brand",
  good: "bg-brand text-on-dark",
  warn: "bg-accent/20 text-accent-ink",
  bad: "bg-danger/10 text-danger",
};

/** Status → tone. Every badge also carries its text, so colour is never the only signal. */
export function statusTone(status: string) {
  const value = status.toUpperCase().replace(/ /g, "_");
  if (["CONFIRMED", "PUBLISHED", "APPROVED", "CAPTURED", "PAID", "PROCESSED", "CONVERTED", "SENT", "DELIVERED", "ACTIVE", "REFUNDED", "BOOKED", "ACCEPTED"].includes(value)) return "good";
  if (["PENDING_PAYMENT", "SUPPLIER_PENDING", "PENDING_APPROVAL", "SUBMITTED", "UNDER_REVIEW", "PENDING", "REFUND_PENDING", "QUOTED", "QUALIFIED", "CONTACTED", "QUEUED", "REQUESTED", "CREATED", "RESUBMISSION_REQUIRED"].includes(value)) return "warn";
  if (["CANCELLED", "REJECTED", "FAILED", "PAYMENT_FAILED", "BLOCKED", "LOST", "ARCHIVED", "SUSPENDED", "DECLINED", "EXPIRED"].includes(value)) return "bad";
  if (["NEW", "DRAFT", "SKIPPED"].includes(value)) return "info";
  return "neutral";
}

export function Badge({ children, tone }: { children: ReactNode; tone?: string }) {
  const resolved = tone ?? (typeof children === "string" ? statusTone(children) : "neutral");
  return <span className={cn("inline-flex whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-bold", tones[resolved] ?? tones.neutral)}>{typeof children === "string" ? humanize(children) : children}</span>;
}

/* ---------- States ---------- */

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-lg border border-danger/30 bg-danger/5 px-6 py-10 text-center">
      <TriangleAlert className="size-7 text-danger" aria-hidden />
      <p className="text-sm font-semibold">{error instanceof Error ? error.message : "Something went wrong."}</p>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted"><Loader2 className="size-4 animate-spin" /> {label}…</div>;
}

/* ---------- Table ---------- */

export interface Column<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (row: T) => ReactNode;
  className?: string;
}

interface TableProps<T> {
  columns: Column<T>[];
  rows: T[] | undefined;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  empty?: ReactNode;
  sort?: { field: string; dir: "asc" | "desc" };
  onSort?: (field: string) => void;
  rowKey: (row: T) => string;
  rowHref?: (row: T) => string;
}

export function DataTable<T>({ columns, rows, loading, error, onRetry, empty = "Nothing here yet.", sort, onSort, rowKey, rowHref }: TableProps<T>) {
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  return (
    <div className="overflow-x-auto rounded-lg bg-canvas shadow-card">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line text-xs uppercase tracking-wide text-ink-muted">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={cn("px-4 py-3 font-semibold", column.className)} aria-sort={sort?.field === column.key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}>
                {column.sortable && onSort ? (
                  <button type="button" onClick={() => onSort(column.key)} className="inline-flex items-center gap-1 uppercase hover:text-brand">
                    {column.label}
                    {sort?.field === column.key ? (sort.dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />) : <ArrowUpDown className="size-3 opacity-40" />}
                  </button>
                ) : column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {loading && !rows ? (
            Array.from({ length: 5 }, (_, index) => <tr key={index}><td colSpan={columns.length} className="px-4 py-3"><div className="h-4 animate-pulse rounded bg-surface" /></td></tr>)
          ) : !rows?.length ? (
            <tr><td colSpan={columns.length} className="px-4 py-12 text-center text-ink-muted">{empty}</td></tr>
          ) : (
            rows.map((row) => (
              <tr key={rowKey(row)} className={cn("align-top", rowHref && "hover:bg-brand-soft/40")}>
                {columns.map((column, index) => {
                  const content = column.render ? column.render(row) : String((row as Record<string, unknown>)[column.key] ?? "—");
                  return (
                    <td key={column.key} className={cn("px-4 py-3", column.className)}>
                      {index === 0 && rowHref ? <Link href={rowHref(row)} className="font-semibold text-brand hover:underline">{content}</Link> : content}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
      {loading && rows && <div className="border-t border-line px-4 py-2 text-xs text-ink-muted"><Loader2 className="mr-1 inline size-3 animate-spin" /> Updating…</div>}
    </div>
  );
}

export function Pagination({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-muted">
      <p>{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total.toLocaleString("en-IN")}</p>
      <div className="flex items-center gap-1">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page" className="grid size-9 place-items-center rounded-md border border-line bg-canvas disabled:opacity-40"><ChevronLeft className="size-4" /></button>
        <span className="px-2">Page {page} of {pages}</span>
        <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page" className="grid size-9 place-items-center rounded-md border border-line bg-canvas disabled:opacity-40"><ChevronRight className="size-4" /></button>
      </div>
    </nav>
  );
}

/** List state for server-side search, sort and pagination. Search is debounced. */
export function useListState(defaults: { sort?: string; dir?: "asc" | "desc"; filters?: Record<string, string> } = {}) {
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState({ field: defaults.sort ?? "createdAt", dir: defaults.dir ?? ("desc" as "asc" | "desc") });
  const [filters, setFilters] = useState<Record<string, string>>(defaults.filters ?? {});
  useEffect(() => {
    const timer = setTimeout(() => { setQ(input.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [input]);
  return {
    page, setPage, input, setInput, q, sort, filters,
    toggleSort: (field: string) => { setSort((current) => ({ field, dir: current.field === field && current.dir === "desc" ? "asc" : "desc" })); setPage(1); },
    setFilter: (key: string, value: string) => { setFilters((current) => ({ ...current, [key]: value })); setPage(1); },
    params: { page, q, sort: sort.field, dir: sort.dir, ...filters },
  };
}

export function SearchBox({ value, onChange, placeholder = "Search" }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <label className="relative block min-w-56 flex-1 sm:max-w-sm">
      <span className="sr-only">{placeholder}</span>
      <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="h-10 w-full rounded-md border border-line bg-canvas pl-9 pr-8 text-sm outline-none focus:border-brand" />
      {value && <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"><X className="size-4" /></button>}
    </label>
  );
}

export function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: (string | { value: string; label: string })[] }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-ink-muted">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 rounded-md border border-line bg-canvas px-2 text-sm outline-none focus:border-brand">
        <option value="">All</option>
        {options.map((option) => {
          const item = typeof option === "string" ? { value: option, label: humanize(option) } : option;
          return <option key={item.value} value={item.value}>{item.label}</option>;
        })}
      </select>
    </label>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center gap-3">{children}</div>;
}

export function DateRange({ from, to, onChange }: { from: string; to: string; onChange: (range: { from: string; to: string }) => void }) {
  const preset = (days: number) => {
    const end = new Date();
    const start = new Date(end.getTime() - (days - 1) * 86_400_000);
    onChange({ from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) });
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {[7, 30, 90, 365].map((days) => <button key={days} type="button" onClick={() => preset(days)} className="h-9 rounded-md border border-line bg-canvas px-3 font-semibold hover:border-brand">{days === 365 ? "12 months" : `${days} days`}</button>)}
      <label className="flex items-center gap-1"><span className="sr-only">From</span><input type="date" value={from} max={to} onChange={(event) => onChange({ from: event.target.value, to })} className="h-9 rounded-md border border-line bg-canvas px-2" /></label>
      <span className="text-ink-muted">to</span>
      <label className="flex items-center gap-1"><span className="sr-only">To</span><input type="date" value={to} min={from} onChange={(event) => onChange({ from, to: event.target.value })} className="h-9 rounded-md border border-line bg-canvas px-2" /></label>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: string; count?: number }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div role="tablist" className="no-scrollbar mb-5 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((tab) => (
        <button key={tab.value} role="tab" type="button" aria-selected={value === tab.value} onClick={() => onChange(tab.value)} className={cn("-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold", value === tab.value ? "border-accent text-brand" : "border-transparent text-ink-muted hover:text-ink")}>
          {tab.label}{tab.count !== undefined && <span className="ml-1 text-xs opacity-70">({tab.count})</span>}
        </button>
      ))}
    </div>
  );
}

/** A small modal form, e.g. "Cancel booking" with a reason. */
export function ActionDialog({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children: ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-6">
        <DialogTitle className="pr-8 font-display text-2xl font-semibold">{title}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-ink-muted">{description ?? " "}</DialogDescription>
        <div className="mt-5">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

export function KeyValues({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {items.map(([label, value]) => <div key={label}><dt className="text-xs text-ink-muted">{label}</dt><dd className="mt-0.5 font-medium">{value ?? "—"}</dd></div>)}
    </dl>
  );
}

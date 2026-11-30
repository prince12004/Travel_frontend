"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { NewTicket, TicketCategory, TicketDetail, TicketStatus, TicketSummary } from "@travel/types";
import { ArrowLeft, LifeBuoy, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/** How a portal talks to /me/tickets (customer session or partner session). */
export interface SupportAdapter {
  list(): Promise<TicketSummary[]>;
  open(input: NewTicket): Promise<TicketDetail>;
  get(reference: string): Promise<TicketDetail | null>;
  reply(reference: string, message: string): Promise<TicketDetail>;
  close(reference: string): Promise<TicketDetail>;
}

export const CATEGORY_LABELS: Record<TicketCategory, string> = { booking: "A booking", payment: "A payment or refund", listing: "A listing", payout: "Payouts", account: "My account", other: "Something else" };
export const STATUS_LABELS: Record<TicketStatus, string> = { OPEN: "Open", AWAITING_REPLY: "Replied", RESOLVED: "Resolved", CLOSED: "Closed" };
const STATUS_TONE: Record<TicketStatus, string> = { OPEN: "bg-accent/15 text-accent-ink", AWAITING_REPLY: "bg-brand-soft text-brand", RESOLVED: "bg-brand text-on-dark", CLOSED: "bg-surface text-ink-muted" };

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return <span className={cn("whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-bold", STATUS_TONE[status])}>{STATUS_LABELS[status]}</span>;
}

const field = "mt-1.5 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand";
const message = (failure: unknown) => (failure instanceof Error ? failure.message : "Something went wrong. Please try again.");

function NewTicketForm({ adapter, categories, basePath, onCancel }: { adapter: SupportAdapter; categories: TicketCategory[]; basePath: string; onCancel: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState<NewTicket>({ subject: "", category: categories[0], bookingReference: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (form.subject.trim().length < 4) return setError("Add a short subject.");
    if (form.message.trim().length < 2) return setError("Tell us how we can help.");
    setBusy(true); setError("");
    try {
      const ticket = await adapter.open({ ...form, bookingReference: form.bookingReference?.trim().toUpperCase() || undefined });
      router.push(`${basePath}/${ticket.reference}`);
    } catch (failure) {
      setError(message(failure));
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border border-line bg-canvas p-5" aria-label="New support ticket">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">What&apos;s it about?<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as TicketCategory })} className={cn(field, "h-10")}>{categories.map((category) => <option key={category} value={category}>{CATEGORY_LABELS[category]}</option>)}</select></label>
        <label className="block text-sm font-medium">Booking reference (optional)<input value={form.bookingReference} onChange={(event) => setForm({ ...form, bookingReference: event.target.value })} maxLength={40} className={cn(field, "h-10 uppercase")} /></label>
        <label className="block text-sm font-medium sm:col-span-2">Subject<input value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} maxLength={140} className={cn(field, "h-10")} /></label>
        <label className="block text-sm font-medium sm:col-span-2">Message<textarea value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} rows={5} maxLength={5000} className={cn(field, "py-2")} /></label>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2"><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Send to support</Button><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button></div>
    </form>
  );
}

/** The requester's ticket list, with a form to open a new one. */
export function TicketsHome({ adapter, basePath, queryKey, categories }: { adapter: SupportAdapter; basePath: string; queryKey: string; categories: TicketCategory[] }) {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: [queryKey], queryFn: () => adapter.list() });
  const [creating, setCreating] = useState(false);
  return (
    <div className="space-y-4">
      {creating ? <NewTicketForm adapter={adapter} categories={categories} basePath={basePath} onCancel={() => setCreating(false)} /> : <Button onClick={() => setCreating(true)}><Plus /> New ticket</Button>}
      {error ? <p role="alert" className="text-sm text-danger">{message(error)} <button type="button" onClick={() => refetch()} className="font-semibold underline">Retry</button></p>
        : isLoading || !data ? <div className="h-24 animate-pulse rounded-md bg-surface" />
        : data.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line px-6 py-10 text-center"><LifeBuoy className="mx-auto size-8 text-brand" strokeWidth={1.5} aria-hidden /><p className="mt-3 font-bold">No tickets yet</p><p className="text-sm text-ink-muted">Open a ticket and our team will reply here.</p></div>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-canvas">
            {data.map((ticket) => (
              <li key={ticket.reference}>
                <Link href={`${basePath}/${ticket.reference}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-surface">
                  <span className="min-w-0"><span className="block truncate font-semibold">{ticket.subject}</span><span className="text-xs text-ink-muted">{ticket.reference} · {CATEGORY_LABELS[ticket.category]} · updated {formatDate(ticket.lastMessageAt, "d MMM, h:mm a")}</span></span>
                  <TicketStatusBadge status={ticket.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}

/** One conversation, as the requester sees it (staff internal notes are never sent). */
export function TicketThread({ ticket, onReply, onClose, back, staffView = false }: { ticket: TicketDetail; onReply?: (text: string) => Promise<void>; onClose?: () => Promise<void>; back?: { href: string; label: string }; staffView?: boolean }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!onReply || text.trim().length < 2) return;
    setBusy(true); setError("");
    try { await onReply(text.trim()); setText(""); } catch (failure) { setError(message(failure)); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      {back && <Link href={back.href} className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><ArrowLeft className="size-4" /> {back.label}</Link>}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-xl font-bold">{ticket.subject}</h2><p className="text-xs text-ink-muted">{ticket.reference} · {CATEGORY_LABELS[ticket.category]}{ticket.bookingReference && ` · Booking ${ticket.bookingReference}`} · opened {formatDate(ticket.createdAt, "d MMM yyyy")}</p></div>
        <TicketStatusBadge status={ticket.status} />
      </div>
      <ol className="space-y-3">
        {ticket.messages.map((item) => (
          <li key={item.id} className={cn("rounded-lg border p-4", item.internal ? "border-dashed border-accent bg-accent/5" : item.fromStaff ? "border-brand/30 bg-brand-soft/40" : "border-line bg-canvas", item.fromStaff && !staffView && "mr-8", !item.fromStaff && !staffView && "ml-8")}>
            <p className="text-xs font-semibold text-ink-muted">{item.internal ? "Internal note · " : ""}{item.author} · {formatDate(item.createdAt, "d MMM, h:mm a")}</p>
            <p className="mt-1.5 whitespace-pre-line text-sm">{item.body}</p>
          </li>
        ))}
      </ol>
      {onReply && ticket.status !== "CLOSED" && (
        <form onSubmit={send} className="space-y-2" aria-label="Reply">
          <label className="block text-sm font-medium">Reply<textarea value={text} onChange={(event) => setText(event.target.value)} rows={4} maxLength={5000} className={cn(field, "py-2")} /></label>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || text.trim().length < 2}>{busy && <Loader2 className="animate-spin" />}Send reply</Button>
            {onClose && <Button type="button" variant="ghost" onClick={async () => { setBusy(true); try { await onClose(); } finally { setBusy(false); } }} disabled={busy}>Close ticket</Button>}
          </div>
        </form>
      )}
      {ticket.status === "CLOSED" && !staffView && <p className="rounded-md bg-surface px-4 py-3 text-sm text-ink-muted">This ticket is closed. Open a new ticket if you need more help.</p>}
    </div>
  );
}

/** Loads a ticket for its requester and wires reply/close. */
export function RequesterTicket({ adapter, reference, basePath, queryKey }: { adapter: SupportAdapter; reference: string; basePath: string; queryKey: string }) {
  const client = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: [queryKey, reference], queryFn: () => adapter.get(reference) });
  if (isLoading) return <div className="h-40 animate-pulse rounded-md bg-surface" />;
  if (error || !data) return <p role="alert" className="text-sm text-danger">{error ? message(error) : "Ticket not found."} <Link href={basePath} className="font-semibold underline">Back to support</Link></p>;
  const refresh = (ticket: TicketDetail) => { client.setQueryData([queryKey, reference], ticket); void client.invalidateQueries({ queryKey: [queryKey], exact: true }); };
  return <TicketThread ticket={data} back={{ href: basePath, label: "All tickets" }} onReply={async (text) => refresh(await adapter.reply(reference, text))} onClose={async () => refresh(await adapter.close(reference))} />;
}

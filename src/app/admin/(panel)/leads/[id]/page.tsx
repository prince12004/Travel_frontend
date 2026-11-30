"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2 } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { inputClass } from "@/components/admin/fields";
import { RequirePermission } from "@/components/admin/shell";
import { ActionDialog, Badge, Card, ErrorState, humanize, KeyValues, PageHeader, Spinner, useAdmin, when } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

interface LeadDetail {
  id: string; reference: string; type: string; status: string; name: string; mobile: string; email: string | null; topic: string | null; message: string | null; details: Record<string, unknown> | null; source: string; createdAt: string;
  assignee: { id: string; name: string } | null;
  customer: { id: string; email: string; profile: { name: string } | null } | null;
  notes: { id: string; body: string; createdAt: string; author: string }[];
  followUps: { id: string; dueAt: string; channel: string; note: string | null; doneAt: string | null; owner: string | null }[];
  assignments: { id: string; assignedAt: string; staff: { profile: { name: string } | null; email: string } }[];
  conversation: { messages: { id: string; sender: string; body: string; createdAt: string }[] } | null;
}

const STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "QUOTED", "CONVERTED", "LOST"];

function Lead({ id }: { id: string }) {
  const { can, toast } = useAdmin();
  const client = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-lead", id], queryFn: () => adminApi<LeadDetail>(`/admin/leads/${id}`) });
  const staff = useQuery({ queryKey: ["staff-directory"], queryFn: () => adminApi<{ id: string; name: string }[]>("/admin/staff-directory"), enabled: can("leads.write") });
  const [note, setNote] = useState("");
  const [followUp, setFollowUp] = useState({ dueAt: "", channel: "call", note: "" });
  const [convert, setConvert] = useState<{ open: boolean; booking: string }>({ open: false, booking: "" });
  const [busy, setBusy] = useState(false);

  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (isLoading || !data) return <Spinner />;
  const writable = can("leads.write");

  const call = async (path: string, method: string, body: unknown, success: string) => {
    setBusy(true);
    try {
      const updated = await adminApi<LeadDetail>(`/admin/leads/${id}${path}`, { method, body });
      client.setQueryData(["admin-lead", id], updated);
      await client.invalidateQueries({ queryKey: ["admin-leads"] });
      toast(success);
      return true;
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "That didn't work", "error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title={data.name} description={<span className="flex flex-wrap items-center gap-2">{data.reference} · {humanize(data.type)} <Badge>{data.status}</Badge></span>} back={{ href: "/admin/leads", label: "Enquiries" }} actions={writable && data.status !== "CONVERTED" && <Button onClick={() => setConvert({ open: true, booking: "" })}>Convert to customer</Button>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card title="Enquiry">
            <KeyValues items={[["Mobile", <a key="m" href={`tel:${data.mobile}`} className="text-brand hover:underline">{data.mobile}</a>], ["Email", data.email ? <a key="e" href={`mailto:${data.email}`} className="text-brand hover:underline">{data.email}</a> : "—"], ["Topic", data.topic], ["Source", data.source], ["Received", when(data.createdAt, true)], ["Customer account", data.customer ? <Link key="c" href={`/admin/customers/${data.customer.id}`} className="text-brand hover:underline">{data.customer.profile?.name ?? data.customer.email}</Link> : "—"]]} />
            {data.details && Object.keys(data.details).length > 0 && <dl className="mt-4 grid gap-2 border-t border-line pt-4 text-sm sm:grid-cols-2">{Object.entries(data.details).map(([key, value]) => <div key={key}><dt className="text-xs text-ink-muted">{humanize(key.replace(/([A-Z])/g, " $1"))}</dt><dd className="font-medium">{String(value)}</dd></div>)}</dl>}
            {data.message && <p className="mt-4 whitespace-pre-wrap rounded-md bg-surface p-3 text-sm">{data.message}</p>}
          </Card>
          {data.conversation && (
            <Card title="Chat transcript">
              <ul className="space-y-2">{data.conversation.messages.map((message) => <li key={message.id} className={cn("max-w-[80%] rounded-lg px-3 py-2 text-sm", message.sender === "visitor" ? "ml-auto bg-brand text-on-dark" : "bg-surface")}>{message.body}</li>)}</ul>
            </Card>
          )}
          <Card title="Notes">
            {writable && (
              <form onSubmit={async (event) => { event.preventDefault(); if (note.trim() && (await call("/notes", "POST", { body: note }, "Note added"))) setNote(""); }} className="mb-4">
                <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} placeholder="What happened on the call? What's next?" className={cn(inputClass, "py-2")} aria-label="New note" />
                <Button type="submit" size="sm" className="mt-2" disabled={busy || !note.trim()}>Add note</Button>
              </form>
            )}
            <ul className="space-y-3">{data.notes.length === 0 && <li className="text-sm text-ink-muted">No notes yet.</li>}{data.notes.map((item) => <li key={item.id} className="border-l-2 border-brand-soft pl-3 text-sm"><p className="whitespace-pre-wrap">{item.body}</p><p className="mt-1 text-xs text-ink-muted">{item.author} · {when(item.createdAt, true)}</p></li>)}</ul>
          </Card>
        </div>
        <div className="space-y-6">
          {writable && (
            <Card title="Status and owner">
              <label className="block text-sm font-medium">Status<select aria-label="Status" value={data.status} onChange={(event) => call("", "PATCH", { status: event.target.value }, "Status updated")} disabled={busy} className={cn(inputClass, "h-10")}>{STATUSES.map((status) => <option key={status} value={status}>{humanize(status)}</option>)}</select></label>
              <label className="mt-4 block text-sm font-medium">Assigned to<select aria-label="Assigned to" value={data.assignee?.id ?? ""} onChange={(event) => event.target.value && call("", "PATCH", { assigneeId: event.target.value }, "Assigned")} disabled={busy || staff.isLoading} className={cn(inputClass, "h-10")}><option value="">Unassigned</option>{staff.data?.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
              {data.assignments.length > 1 && <p className="mt-2 text-xs text-ink-muted">Previously: {data.assignments.slice(1).map((item) => item.staff.profile?.name ?? item.staff.email).join(", ")}</p>}
            </Card>
          )}
          <Card title="Follow-ups">
            <ul className="mb-4 space-y-2">
              {data.followUps.length === 0 && <li className="text-sm text-ink-muted">Nothing scheduled.</li>}
              {data.followUps.map((item) => (
                <li key={item.id} className={cn("flex items-start justify-between gap-2 rounded-md border border-line p-3 text-sm", item.doneAt && "opacity-60")}>
                  <div><p className="font-semibold">{humanize(item.channel)} · {when(item.dueAt, true)}</p>{item.note && <p className="text-ink-muted">{item.note}</p>}<p className="text-xs text-ink-muted">{item.owner}{item.doneAt ? ` · done ${when(item.doneAt, true)}` : new Date(item.dueAt) < new Date() ? " · overdue" : ""}</p></div>
                  {writable && !item.doneAt && <button type="button" onClick={() => call(`/follow-ups/${item.id}/done`, "POST", {}, "Marked done")} aria-label="Mark done" className="grid size-8 shrink-0 place-items-center rounded-md border border-line text-brand hover:bg-brand-soft"><Check className="size-4" /></button>}
                </li>
              ))}
            </ul>
            {writable && (
              <form onSubmit={async (event) => { event.preventDefault(); if (await call("/follow-ups", "POST", { ...followUp, dueAt: followUp.dueAt }, "Follow-up scheduled")) setFollowUp({ dueAt: "", channel: "call", note: "" }); }} className="space-y-2 border-t border-line pt-4">
                <p className="text-sm font-semibold">Schedule a reminder</p>
                <input type="datetime-local" required value={followUp.dueAt} onChange={(event) => setFollowUp((current) => ({ ...current, dueAt: event.target.value }))} className={cn(inputClass, "mt-0 h-10")} aria-label="Due" />
                <select value={followUp.channel} onChange={(event) => setFollowUp((current) => ({ ...current, channel: event.target.value }))} className={cn(inputClass, "mt-0 h-10")} aria-label="Channel">{["call", "email", "whatsapp", "meeting"].map((channel) => <option key={channel} value={channel}>{humanize(channel)}</option>)}</select>
                <input value={followUp.note} onChange={(event) => setFollowUp((current) => ({ ...current, note: event.target.value }))} placeholder="Note (optional)" className={cn(inputClass, "mt-0 h-10")} aria-label="Note" />
                <Button type="submit" size="sm" disabled={busy}>Schedule</Button>
              </form>
            )}
          </Card>
        </div>
      </div>
      <ActionDialog open={convert.open} onOpenChange={(open) => setConvert((current) => ({ ...current, open }))} title="Convert this enquiry" description="Marks it converted and links it to a customer account (created if needed; the customer sets a password with 'Forgot password').">
        <form onSubmit={async (event) => { event.preventDefault(); if (await call("/convert", "POST", { bookingReference: convert.booking || undefined }, "Enquiry converted")) setConvert({ open: false, booking: "" }); }} className="space-y-4">
          <label className="block text-sm font-medium">Booking reference (optional)<input value={convert.booking} onChange={(event) => setConvert((current) => ({ ...current, booking: event.target.value.toUpperCase() }))} placeholder="e.g. MT7K2Q9XFA" className={cn(inputClass, "h-10")} /></label>
          {!data.email && <p className="text-sm text-accent-ink">This enquiry has no email, so no customer account can be created.</p>}
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setConvert({ open: false, booking: "" })}>Cancel</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Convert</Button></div>
        </form>
      </ActionDialog>
    </>
  );
}

export default function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <RequirePermission permission="leads.read"><Lead id={id} /></RequirePermission>;
}

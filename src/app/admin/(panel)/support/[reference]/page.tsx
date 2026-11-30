"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { TicketDetail } from "@travel/types";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { use, useState, type FormEvent } from "react";
import { RequirePermission } from "@/components/admin/shell";
import { Card, ErrorState, PageHeader, Spinner, useAdmin } from "@/components/admin/ui";
import { inputClass } from "@/components/admin/fields";
import { TicketThread } from "@/components/support/tickets";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

const HOME: Record<string, string> = { customer: "/admin/customers", vendor: "/admin/vendors", agent: "/admin/agents" };

function Ticket({ reference }: { reference: string }) {
  const { me, can, toast } = useAdmin();
  const client = useQueryClient();
  const key = ["admin-ticket", reference];
  const { data, error, refetch } = useQuery({ queryKey: key, queryFn: () => adminApi<TicketDetail>(`/admin/tickets/${reference}`) });
  const [text, setText] = useState("");
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const save = async (promise: Promise<TicketDetail>, done: string) => {
    setBusy(true);
    try { client.setQueryData(key, await promise); void client.invalidateQueries({ queryKey: ["admin-tickets"] }); toast(done); return true; }
    catch (failure) { toast(failure instanceof Error ? failure.message : "Couldn't save", "error"); return false; }
    finally { setBusy(false); }
  };
  const reply = async (event: FormEvent) => {
    event.preventDefault();
    if (text.trim().length < 2) return;
    if (await save(adminApi<TicketDetail>(`/admin/tickets/${reference}/messages`, { method: "POST", body: { message: text.trim(), internal } }), internal ? "Note added" : "Reply sent")) { setText(""); setInternal(false); }
  };
  const update = (body: Record<string, unknown>, done: string) => save(adminApi<TicketDetail>(`/admin/tickets/${reference}`, { method: "PATCH", body }), done);
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Spinner />;
  const write = can("support.write");
  return (
    <>
      <PageHeader title={data.subject} back={{ href: "/admin/support", label: "Support tickets" }} />
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <TicketThread ticket={data} staffView />
          {write && (
            <form onSubmit={reply} className="space-y-2 rounded-lg bg-canvas p-5 shadow-card" aria-label="Staff reply">
              <label className="block text-sm font-medium">{internal ? "Internal note (only staff see this)" : `Reply to ${data.requester.name}`}<textarea value={text} onChange={(event) => setText(event.target.value)} rows={4} maxLength={5000} className={cn(inputClass, "py-2", internal && "border-accent")} /></label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={internal} onChange={(event) => setInternal(event.target.checked)} className="size-4 accent-[var(--brand)]" /> Internal note</label>
              <Button type="submit" disabled={busy || text.trim().length < 2}>{busy && <Loader2 className="animate-spin" />}{internal ? "Add note" : "Send reply"}</Button>
            </form>
          )}
        </div>
        <aside className="space-y-4">
          <Card title="Details">
            <dl className="space-y-2 text-sm">
              <div><dt className="text-ink-muted">From</dt><dd className="font-semibold">{data.requester.name} <span className="font-normal text-ink-muted">({data.requester.role})</span></dd><dd><Link href={HOME[data.requester.role] ?? "/admin/customers"} className="text-xs text-brand hover:underline">Open {data.requester.role}s</Link></dd></div>
              {data.bookingReference && <div><dt className="text-ink-muted">Booking</dt><dd><Link href={`/admin/bookings/${data.bookingReference}`} className="font-semibold text-brand hover:underline">{data.bookingReference}</Link></dd></div>}
              <div><dt className="text-ink-muted">Assigned to</dt><dd className="font-semibold">{data.assignee?.name ?? "Nobody"}</dd></div>
            </dl>
            {write && (
              <div className="mt-4 space-y-3">
                {data.assignee?.id !== me.id && <Button size="sm" variant="outline" className="w-full" onClick={() => update({ assigneeId: me.id }, "Assigned to you")} disabled={busy}>Assign to me</Button>}
                <label className="block text-sm font-medium">Status<select aria-label="Status" value={data.status} onChange={(event) => update({ status: event.target.value }, "Status updated")} disabled={busy} className={cn(inputClass, "h-10")}>{[["OPEN", "Open"], ["AWAITING_REPLY", "Replied"], ["RESOLVED", "Resolved"], ["CLOSED", "Closed"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                <label className="block text-sm font-medium">Priority<select aria-label="Priority" value={data.priority} onChange={(event) => update({ priority: event.target.value }, "Priority updated")} disabled={busy} className={cn(inputClass, "h-10")}>{["LOW", "NORMAL", "HIGH"].map((value) => <option key={value}>{value}</option>)}</select></label>
              </div>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}

export default function TicketPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  return <RequirePermission permission="support.read"><Ticket reference={reference} /></RequirePermission>;
}

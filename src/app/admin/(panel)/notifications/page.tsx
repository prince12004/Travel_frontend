"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { RequirePermission } from "@/components/admin/shell";
import { Badge, Card, DataTable, FilterSelect, PageHeader, Pagination, SearchBox, Toolbar, useAdmin, useListState, when, type Column } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, qs, type Paged } from "@/lib/admin-api";

interface LogRow { id: string; event: string; channel: string; recipient: string; status: string; attempts: number; error: string | null; createdAt: string; sentAt: string | null }
type Logs = Paged<LogRow> & { providers: Record<"email" | "sms" | "whatsapp", boolean> };

const CHANNEL_SETUP: Record<string, string> = { email: "SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM", sms: "MSG91_AUTH_KEY, MSG91_SENDER_ID", whatsapp: "WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID" };

function Notifications() {
  const { can, toast } = useAdmin();
  const list = useListState();
  const [retrying, setRetrying] = useState("");
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-notification-logs", list.params], queryFn: () => adminApi<Logs>(`/admin/notification-logs${qs(list.params)}`) });
  const retry = async (row: LogRow) => {
    setRetrying(row.id);
    try {
      await adminApi(`/admin/notification-logs/${row.id}/retry`, { method: "POST" });
      await refetch();
      toast("Retry sent");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't retry", "error");
    } finally {
      setRetrying("");
    }
  };
  const columns: Column<LogRow>[] = [
    { key: "createdAt", label: "When", render: (row) => when(row.createdAt, true) },
    { key: "event", label: "Event", render: (row) => <code className="text-xs">{row.event}</code> },
    { key: "channel", label: "Channel", render: (row) => row.channel.toUpperCase() },
    { key: "recipient", label: "Recipient" },
    { key: "status", label: "Status", render: (row) => <><Badge>{row.status}</Badge>{row.error && <span className="mt-1 block max-w-xs text-xs text-ink-muted">{row.error}</span>}</> },
    { key: "attempts", label: "Attempts", className: "text-right" },
    ...(can("notifications.write") ? [{ key: "retry", label: "", className: "text-right", render: (row: LogRow) => row.status === "FAILED" ? <Button size="sm" variant="outline" disabled={retrying === row.id} onClick={() => retry(row)}>Retry</Button> : null }] : []),
  ];
  return (
    <>
      <PageHeader title="Notifications" description="Every email, SMS and WhatsApp message the platform tried to send." actions={<Button asChild variant="outline"><Link href="/admin/content/notification-templates">Edit message templates</Link></Button>} />
      {data && (
        <Card title="Delivery channels" className="mb-6">
          <ul className="grid gap-3 sm:grid-cols-3">
            {(["email", "sms", "whatsapp"] as const).map((channel) => (
              <li key={channel} className="rounded-md border border-line p-3 text-sm">
                <div className="flex items-center justify-between"><span className="font-semibold">{channel === "sms" ? "SMS (MSG91)" : channel === "whatsapp" ? "WhatsApp Cloud API" : "Email (SMTP)"}</span><Badge tone={data.providers[channel] ? "good" : "warn"}>{data.providers[channel] ? "Connected" : "Not configured"}</Badge></div>
                {!data.providers[channel] && <p className="mt-1 text-xs text-ink-muted">Messages are logged as skipped until these server settings are added: {CHANNEL_SETUP[channel]}.</p>}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder="Recipient or event" />
        <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={["QUEUED", "SENT", "DELIVERED", "FAILED", "SKIPPED"]} />
        <FilterSelect label="Channel" value={list.filters.channel ?? ""} onChange={(value) => list.setFilter("channel", value)} options={[{ value: "email", label: "Email" }, { value: "sms", label: "SMS" }, { value: "whatsapp", label: "WhatsApp" }]} />
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.id} empty="No messages match." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

export default function NotificationsPage() {
  return <RequirePermission permission="notifications.read"><Notifications /></RequirePermission>;
}

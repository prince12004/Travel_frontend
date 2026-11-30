"use client";

import { useQuery } from "@tanstack/react-query";
import { Fragment, useState } from "react";
import { RequirePermission } from "@/components/admin/shell";
import { DataTable, FilterSelect, PageHeader, Pagination, SearchBox, Toolbar, humanize, useListState, when, type Column } from "@/components/admin/ui";
import { adminApi, qs, type Paged } from "@/lib/admin-api";

interface AuditRow { id: string; action: string; entity: string; entityId: string | null; before: unknown; after: unknown; by: string; createdAt: string }

const ENTITIES = ["booking", "refund", "lead", "user", "agent", "vendor", "wallet", "vendor_payout", "role", "package", "property", "homepage_section", "navigation", "media", "system_setting", "notification_log", "destinations", "offers", "banners", "blogs", "pages", "faqs", "testimonials", "commission-rules", "notification-templates"];

function Change({ row }: { row: AuditRow }) {
  const [open, setOpen] = useState(false);
  if (row.before == null && row.after == null) return <span className="text-ink-muted">—</span>;
  return (
    <Fragment>
      <button type="button" className="text-xs font-semibold text-brand hover:underline" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? "Hide" : "View"} details</button>
      {open && (
        <div className="mt-2 grid max-w-xl gap-2 text-xs">
          {row.before != null && <div><p className="font-semibold">Before</p><pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-surface p-2">{JSON.stringify(row.before, null, 2)}</pre></div>}
          {row.after != null && <div><p className="font-semibold">After</p><pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-surface p-2">{JSON.stringify(row.after, null, 2)}</pre></div>}
        </div>
      )}
    </Fragment>
  );
}

const columns: Column<AuditRow>[] = [
  { key: "createdAt", label: "When", render: (row) => when(row.createdAt, true) },
  { key: "by", label: "Who" },
  { key: "action", label: "Action", render: (row) => humanize(row.action) },
  { key: "entity", label: "Record", render: (row) => <><span className="block">{humanize(row.entity)}</span>{row.entityId && <code className="text-xs text-ink-muted">{row.entityId}</code>}</> },
  { key: "change", label: "Change", render: (row) => <Change row={row} /> },
];

function Audit() {
  const list = useListState();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-audit", list.params], queryFn: () => adminApi<Paged<AuditRow>>(`/admin/audit${qs(list.params)}`) });
  return (
    <>
      <PageHeader title="Audit log" description="A permanent record of every change made in the admin panel." />
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder="Action or record id" />
        <FilterSelect label="Record type" value={list.filters.entity ?? ""} onChange={(value) => list.setFilter("entity", value)} options={ENTITIES.map((value) => ({ value, label: humanize(value) }))} />
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.id} empty="Nothing recorded yet." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

export default function AuditPage() {
  return <RequirePermission permission="audit.read"><Audit /></RequirePermission>;
}

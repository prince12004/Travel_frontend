"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { RequirePermission } from "@/components/admin/shell";
import { Badge, DataTable, FilterSelect, PageHeader, Pagination, SearchBox, Toolbar, useListState, when, type Column } from "@/components/admin/ui";
import { CATEGORY_LABELS, TicketStatusBadge } from "@/components/support/tickets";
import { adminApi, qs, type Paged } from "@/lib/admin-api";
import type { TicketCategory, TicketStatus } from "@travel/types";

interface Row { reference: string; subject: string; category: TicketCategory; status: TicketStatus; priority: string; requester: { role: string; name: string }; assignee: string | null; lastMessageAt: string }

const columns: Column<Row>[] = [
  { key: "reference", label: "Ticket", render: (row) => <span className="font-mono text-xs">{row.reference}</span> },
  { key: "subject", label: "Subject", render: (row) => <span><Link href={`/admin/support/${row.reference}`} className="block font-semibold hover:text-brand">{row.subject}</Link><span className="text-xs text-ink-muted">{CATEGORY_LABELS[row.category]}</span></span> },
  { key: "requester", label: "From", render: (row) => <span>{row.requester.name} <Badge tone="neutral">{row.requester.role}</Badge></span> },
  { key: "priority", label: "Priority", render: (row) => <Badge tone={row.priority === "HIGH" ? "bad" : "neutral"}>{row.priority}</Badge> },
  { key: "assignee", label: "Assigned", render: (row) => row.assignee ?? <span className="text-ink-muted">Nobody</span> },
  { key: "status", label: "Status", render: (row) => <TicketStatusBadge status={row.status} /> },
  { key: "lastMessageAt", label: "Updated", render: (row) => when(row.lastMessageAt) },
];

function Inbox() {
  const list = useListState();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-tickets", list.params], queryFn: () => adminApi<Paged<Row>>(`/admin/tickets${qs(list.params)}`) });
  return (
    <>
      <PageHeader title="Support tickets" description="Help requests from customers, vendors and agents. Open and replied tickets show by default." />
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder="Ticket, subject or booking" />
        <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={[{ value: "OPEN", label: "Open" }, { value: "AWAITING_REPLY", label: "Replied" }, { value: "RESOLVED", label: "Resolved" }, { value: "CLOSED", label: "Closed" }]} />
        <FilterSelect label="From" value={list.filters.role ?? ""} onChange={(value) => list.setFilter("role", value)} options={[{ value: "customer", label: "Customers" }, { value: "vendor", label: "Vendors" }, { value: "agent", label: "Agents" }]} />
        <FilterSelect label="Assigned" value={list.filters.mine ?? ""} onChange={(value) => list.setFilter("mine", value)} options={[{ value: "true", label: "To me" }]} />
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.reference} rowHref={(row) => `/admin/support/${row.reference}`} empty="No tickets here." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

export default function SupportInboxPage() {
  return <RequirePermission permission="support.read"><Inbox /></RequirePermission>;
}

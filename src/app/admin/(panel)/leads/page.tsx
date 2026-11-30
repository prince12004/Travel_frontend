"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { RequirePermission } from "@/components/admin/shell";
import { Badge, DataTable, FilterSelect, humanize, PageHeader, Pagination, SearchBox, Toolbar, useAdmin, useListState, when, type Column } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, adminDownload, qs, type Paged } from "@/lib/admin-api";

interface LeadRow { id: string; reference: string; type: string; status: string; name: string; mobile: string; email: string | null; topic: string | null; source: string; createdAt: string; assignee: { id: string; name: string } | null; nextFollowUp: string | null }

const LEAD_STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "QUOTED", "CONVERTED", "LOST"];
const LEAD_TYPES = ["general", "holiday-package", "custom-package", "group-tour", "visa", "forex", "travel-insurance", "flight", "callback", "chat"];

const columns: Column<LeadRow>[] = [
  { key: "reference", label: "Reference" },
  { key: "name", label: "Contact", render: (row) => <><span className="block font-medium">{row.name}</span><span className="text-xs text-ink-muted">{row.mobile}{row.email ? ` · ${row.email}` : ""}</span></> },
  { key: "type", label: "Enquiry", render: (row) => <><span className="block">{humanize(row.type)}</span><span className="text-xs text-ink-muted">{row.topic ?? ""}</span></> },
  { key: "status", label: "Status", render: (row) => <Badge>{row.status}</Badge> },
  { key: "assignee", label: "Assigned to", render: (row) => row.assignee?.name ?? <span className="text-ink-muted">Unassigned</span> },
  { key: "nextFollowUp", label: "Next follow-up", render: (row) => (row.nextFollowUp ? <span className={new Date(row.nextFollowUp) < new Date() ? "font-semibold text-danger" : ""}>{when(row.nextFollowUp, true)}</span> : "—") },
  { key: "source", label: "Source", render: (row) => <span className="text-xs text-ink-muted">{row.source}</span> },
  { key: "createdAt", label: "Received", sortable: true, render: (row) => when(row.createdAt, true) },
];

function Leads() {
  const { can, toast } = useAdmin();
  const list = useListState();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-leads", list.params], queryFn: () => adminApi<Paged<LeadRow>>(`/admin/leads${qs(list.params)}`), refetchInterval: 30_000 });
  const exportAs = (format: string) => adminDownload(`/admin/leads/export${qs({ ...list.params, format })}`, `leads.${format}`).catch((failure) => toast(failure instanceof Error ? failure.message : "Export failed", "error"));
  return (
    <>
      <PageHeader title="Enquiries & CRM" description="Every lead from forms, chat and callbacks." actions={can("leads.export") && <><Button variant="outline" size="sm" onClick={() => exportAs("csv")}><Download /> CSV</Button><Button variant="outline" size="sm" onClick={() => exportAs("xlsx")}><Download /> Excel</Button><Button variant="outline" size="sm" onClick={() => exportAs("pdf")}><Download /> PDF</Button></>} />
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder="Name, mobile, email, reference" />
        <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={LEAD_STATUSES} />
        <FilterSelect label="Type" value={list.filters.type ?? ""} onChange={(value) => list.setFilter("type", value)} options={LEAD_TYPES} />
        <FilterSelect label="Assigned" value={list.filters.assignee ?? ""} onChange={(value) => list.setFilter("assignee", value)} options={[{ value: "me", label: "To me" }, { value: "none", label: "Unassigned" }]} />
        <FilterSelect label="Source" value={list.filters.source ?? ""} onChange={(value) => list.setFilter("source", value)} options={[{ value: "chat", label: "Chat" }, { value: "package", label: "Package pages" }, { value: "destination", label: "Destination pages" }, { value: "contact-page", label: "Contact page" }, { value: "callback", label: "Callbacks" }]} />
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} sort={list.sort} onSort={list.toggleSort} rowKey={(row) => row.id} rowHref={(row) => `/admin/leads/${row.id}`} empty="No enquiries match." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

export default function LeadsPage() {
  return <RequirePermission permission="leads.read"><Leads /></RequirePermission>;
}

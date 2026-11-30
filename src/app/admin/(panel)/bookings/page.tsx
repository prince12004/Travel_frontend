"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { RequirePermission } from "@/components/admin/shell";
import { Badge, DataTable, FilterSelect, humanize, money, PageHeader, Pagination, SearchBox, Toolbar, useListState, when, type Column } from "@/components/admin/ui";
import { adminApi, qs, type Paged } from "@/lib/admin-api";

interface BookingRow { reference: string; category: string; channel: string; status: string; title: string; contactName: string; contactEmail: string; totalAmount: number; travelStart: string | null; createdAt: string; paymentStatus: string; cancellationRequested: boolean }

const STATUSES = ["PENDING_PAYMENT", "PAYMENT_FAILED", "PAID", "SUPPLIER_PENDING", "CONFIRMED", "CANCELLED", "REFUND_PENDING", "REFUNDED"];
const CATEGORIES = ["FLIGHT", "HOTEL", "VILLA", "RESORT", "PACKAGE", "CUSTOM_PACKAGE", "VEHICLE"];

const columns: Column<BookingRow>[] = [
  { key: "reference", label: "Reference", sortable: true },
  { key: "title", label: "Booking", render: (row) => <><span className="block font-medium">{row.title}</span><span className="text-xs text-ink-muted">{humanize(row.category)} · {row.channel}</span></> },
  { key: "contactName", label: "Customer", render: (row) => <><span className="block">{row.contactName}</span><span className="text-xs text-ink-muted">{row.contactEmail}</span></> },
  { key: "status", label: "Status", render: (row) => <div className="flex flex-col items-start gap-1"><Badge>{row.status}</Badge>{row.cancellationRequested && <Badge tone="warn">Cancellation requested</Badge>}</div> },
  { key: "paymentStatus", label: "Payment", render: (row) => <Badge tone={row.paymentStatus === "Paid" ? "good" : row.paymentStatus === "Failed" ? "bad" : "neutral"}>{row.paymentStatus}</Badge> },
  { key: "travelStart", label: "Travel", sortable: true, render: (row) => when(row.travelStart) },
  { key: "totalAmount", label: "Total", sortable: true, className: "text-right", render: (row) => <span className="tabular-nums">{money(row.totalAmount)}</span> },
  { key: "createdAt", label: "Booked", sortable: true, render: (row) => when(row.createdAt, true) },
];

function BookingsList() {
  const search = useSearchParams();
  const list = useListState({ filters: { status: search.get("status") ?? "" } });
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-bookings", list.params], queryFn: () => adminApi<Paged<BookingRow>>(`/admin/bookings${qs(list.params)}`), refetchInterval: 30_000 });
  return (
    <>
      <PageHeader title="Bookings" description="Every booking across flights, stays, packages and custom trips." />
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder="Reference, customer, email" />
        <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={STATUSES} />
        <FilterSelect label="Type" value={list.filters.category ?? ""} onChange={(value) => list.setFilter("category", value)} options={CATEGORIES} />
        <FilterSelect label="Channel" value={list.filters.channel ?? ""} onChange={(value) => list.setFilter("channel", value)} options={["B2C", "B2B"]} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={list.filters.cancellationRequested === "true"} onChange={(event) => list.setFilter("cancellationRequested", event.target.checked ? "true" : "")} className="size-4 accent-[var(--brand)]" /> Cancellation requests</label>
        <label className="flex items-center gap-1 text-sm text-ink-muted">From <input type="date" value={list.filters.from ?? ""} onChange={(event) => list.setFilter("from", event.target.value)} className="h-10 rounded-md border border-line bg-canvas px-2" /></label>
        <label className="flex items-center gap-1 text-sm text-ink-muted">To <input type="date" value={list.filters.to ?? ""} onChange={(event) => list.setFilter("to", event.target.value)} className="h-10 rounded-md border border-line bg-canvas px-2" /></label>
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} sort={list.sort} onSort={list.toggleSort} rowKey={(row) => row.reference} rowHref={(row) => `/admin/bookings/${row.reference}`} empty="No bookings match." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

export default function BookingsPage() {
  return <RequirePermission permission="bookings.read"><Suspense><BookingsList /></Suspense></RequirePermission>;
}

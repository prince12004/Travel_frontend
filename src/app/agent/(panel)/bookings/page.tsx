"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge, DataTable, FilterSelect, PageHeader, Pagination, SearchBox, Toolbar, money, useListState, when, type Column } from "@/components/admin/ui";
import { partnerApi, qs, type Paged } from "@/lib/partner-api";

interface Row { reference: string; title: string; subtitle: string; status: string; totalAmount: number; contactName: string; travelStart: string | null; createdAt: string; holdExpiresAt: string | null }

const columns: Column<Row>[] = [
  { key: "reference", label: "Reference" },
  { key: "title", label: "Booking", render: (row) => <><span className="block font-medium">{row.title}</span><span className="text-xs text-ink-muted">{row.subtitle}</span></> },
  { key: "contactName", label: "Customer" },
  { key: "status", label: "Status", render: (row) => <><Badge>{row.status}</Badge>{row.status === "PENDING_PAYMENT" && row.holdExpiresAt && <span className="mt-1 block text-xs text-ink-muted">Pay by {when(row.holdExpiresAt, true)}</span>}</> },
  { key: "travelStart", label: "Travel", render: (row) => when(row.travelStart) },
  { key: "totalAmount", label: "Amount", className: "text-right", render: (row) => money(row.totalAmount) },
];

export default function Bookings() {
  const list = useListState();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["agent-bookings", list.params], queryFn: () => partnerApi<Paged<Row>>(`/agent/bookings${qs(list.params)}`) });
  return (
    <>
      <PageHeader title="Bookings" description="Bookings you've made for your customers." />
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder="Reference, customer or trip" />
        <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={["PENDING_PAYMENT", "SUPPLIER_PENDING", "CONFIRMED", "CANCELLED", "REFUND_PENDING", "REFUNDED"]} />
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.reference} rowHref={(row) => `/agent/bookings/${row.reference}`} empty="No bookings yet." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

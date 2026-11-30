"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Badge, DataTable, FilterSelect, PageHeader, Pagination, StatTile, Toolbar, money, useListState, when, type Column } from "@/components/admin/ui";
import { partnerApi, qs, type Paged } from "@/lib/partner-api";

interface Row { id: string; amount: number; settled: boolean; createdAt: string; booking: { reference: string; title: string; status: string; totalAmount: number } }

const columns: Column<Row>[] = [
  { key: "booking", label: "Booking", render: (row) => <Link href={`/agent/bookings/${row.booking.reference}`} className="font-semibold text-brand hover:underline">{row.booking.reference}<span className="block text-xs font-normal text-ink-muted">{row.booking.title}</span></Link> },
  { key: "status", label: "Booking status", render: (row) => <Badge>{row.booking.status}</Badge> },
  { key: "createdAt", label: "Earned", render: (row) => when(row.createdAt) },
  { key: "amount", label: "Commission", className: "text-right", render: (row) => money(row.amount) },
  { key: "settled", label: "Payment", render: (row) => <Badge tone={row.settled ? "good" : "warn"}>{row.settled ? "PAID" : "PENDING"}</Badge> },
];

export default function Commissions() {
  const list = useListState();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["agent-commissions", list.params], queryFn: () => partnerApi<Paged<Row> & { totals: { earned: number; pending: number } }>(`/agent/commissions${qs(list.params)}`) });
  return (
    <>
      <PageHeader title="Commissions" description="Earned on paid bookings, and paid into your wallet once each booking is confirmed." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatTile label="Paid to wallet" value={money(data?.totals.earned ?? 0)} />
        <StatTile label="Pending" value={money(data?.totals.pending ?? 0)} hint="Paid after the supplier confirms" />
      </div>
      <Toolbar><FilterSelect label="Payment" value={list.filters.settled ?? ""} onChange={(value) => list.setFilter("settled", value)} options={[{ value: "true", label: "Paid" }, { value: "false", label: "Pending" }]} /></Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.id} empty="No commissions yet." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

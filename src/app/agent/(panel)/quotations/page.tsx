"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Plus } from "lucide-react";
import { usePartner } from "@/components/partner/shell";
import { Badge, DataTable, FilterSelect, PageHeader, Pagination, SearchBox, Toolbar, money, useListState, when, type Column } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { partnerApi, qs, type Paged } from "@/lib/partner-api";

interface Row { id: string; reference: string; status: string; sellAmount: number; netAmount: number; validUntil: string; createdAt: string; customer: { name: string }; items: { label: string }[] }

const columns: Column<Row>[] = [
  { key: "reference", label: "Reference" },
  { key: "customer", label: "Customer", render: (row) => row.customer.name },
  { key: "items", label: "Items", render: (row) => <span className="line-clamp-2 max-w-xs">{row.items.map((item) => item.label).join(", ")}</span> },
  { key: "status", label: "Status", render: (row) => <Badge>{row.status}</Badge> },
  { key: "sellAmount", label: "Customer price", className: "text-right", render: (row) => money(row.sellAmount) },
  { key: "margin", label: "Your margin", className: "text-right", render: (row) => money(row.sellAmount - row.netAmount) },
  { key: "validUntil", label: "Valid until", render: (row) => when(row.validUntil) },
];

export default function Quotations() {
  const { approved } = usePartner();
  const list = useListState();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["agent-quotations", list.params], queryFn: () => partnerApi<Paged<Row>>(`/agent/quotations${qs(list.params)}`) });
  return (
    <>
      <PageHeader title="Quotations" description="Priced quotes for your customers, with your agency's branding." actions={approved && <Button asChild><Link href="/agent/quotations/new"><Plus /> New quotation</Link></Button>} />
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder="Reference or customer" />
        <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={["DRAFT", "SENT", "ACCEPTED", "DECLINED", "BOOKED"]} />
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.id} rowHref={(row) => `/agent/quotations/${row.id}`} empty="No quotations yet." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

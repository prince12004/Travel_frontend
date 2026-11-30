"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";
import { RequirePermission } from "@/components/admin/shell";
import { Badge, DataTable, FilterSelect, humanize, money, PageHeader, Pagination, SearchBox, Toolbar, useAdmin, useListState, when, type Column } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, qs, type Paged } from "@/lib/admin-api";

interface PropertyRow { id: string; slug: string; name: string; type: string; city: string; vendor: string | null; status: string; rooms: number; fromPrice: number | null; updatedAt: string }

const columns: Column<PropertyRow>[] = [
  { key: "name", label: "Property", sortable: true, render: (row) => <><span className="block font-medium">{row.name}</span><span className="text-xs text-ink-muted">{humanize(row.type)} · {row.city}</span></> },
  { key: "vendor", label: "Vendor", render: (row) => row.vendor ?? <span className="text-ink-muted">Platform</span> },
  { key: "rooms", label: "Room types" },
  { key: "fromPrice", label: "From / night", className: "text-right", render: (row) => money(row.fromPrice) },
  { key: "status", label: "Status", render: (row) => <Badge>{row.status}</Badge> },
  { key: "updatedAt", label: "Updated", sortable: true, render: (row) => when(row.updatedAt) },
];

function Properties() {
  const { can } = useAdmin();
  const list = useListState({ sort: "updatedAt" });
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-properties", list.params], queryFn: () => adminApi<Paged<PropertyRow>>(`/admin/properties${qs(list.params)}`) });
  return (
    <>
      <PageHeader title="Hotels, villas & resorts" description="New and vendor-edited listings wait for approval before going live." actions={can("catalog.write") && <Button asChild><Link href="/admin/properties/new"><Plus /> New property</Link></Button>} />
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder="Name, slug or address" />
        <FilterSelect label="Type" value={list.filters.type ?? ""} onChange={(value) => list.setFilter("type", value)} options={["HOTEL", "VILLA", "RESORT"]} />
        <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={["PENDING_APPROVAL", "PUBLISHED", "REJECTED", "DRAFT", "ARCHIVED"]} />
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} sort={list.sort} onSort={list.toggleSort} rowKey={(row) => row.id} rowHref={(row) => `/admin/properties/${row.id}`} empty="No properties match." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

export default function PropertiesPage() {
  return <RequirePermission permission="catalog.read"><Properties /></RequirePermission>;
}

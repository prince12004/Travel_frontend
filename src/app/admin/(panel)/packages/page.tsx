"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";
import { RequirePermission } from "@/components/admin/shell";
import { Badge, DataTable, FilterSelect, money, PageHeader, Pagination, SearchBox, Toolbar, useAdmin, useListState, when, type Column } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, qs, type Paged } from "@/lib/admin-api";

interface PackageRow { id: string; slug: string; title: string; destination: string; nights: number; categories: string[]; status: string; featured: boolean; price: number | null; updatedAt: string }

const columns: Column<PackageRow>[] = [
  { key: "title", label: "Package", sortable: true, render: (row) => <><span className="block font-medium">{row.title}</span><span className="text-xs text-ink-muted">/packages/{row.slug}</span></> },
  { key: "destination", label: "Destination" },
  { key: "nights", label: "Nights" },
  { key: "categories", label: "Categories", render: (row) => <span className="text-xs">{row.categories.join(", ")}</span> },
  { key: "price", label: "From", className: "text-right", render: (row) => money(row.price) },
  { key: "status", label: "Status", render: (row) => <Badge>{row.status}</Badge> },
  { key: "updatedAt", label: "Updated", render: (row) => when(row.updatedAt) },
];

function Packages() {
  const { can } = useAdmin();
  const list = useListState({ sort: "sortOrder", dir: "asc" });
  const categories = useQuery({ queryKey: ["category-options", "package"], queryFn: () => adminApi<{ id: string; name: string; parentId: string | null }[]>("/admin/category-options?scope=package") });
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-packages", list.params], queryFn: () => adminApi<Paged<PackageRow>>(`/admin/packages${qs(list.params)}`) });
  return (
    <>
      <PageHeader title="Holiday packages" description="Published packages appear on the website within seconds of saving." actions={can("catalog.write") && <Button asChild><Link href="/admin/packages/new"><Plus /> New package</Link></Button>} />
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder="Title, slug or destination" />
        <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={["DRAFT", "PUBLISHED", "ARCHIVED"]} />
        <FilterSelect label="Category" value={list.filters.category ?? ""} onChange={(value) => list.setFilter("category", value)} options={(categories.data ?? []).map((category) => ({ value: category.id, label: `${category.parentId ? "↳ " : ""}${category.name}` }))} />
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} sort={list.sort} onSort={list.toggleSort} rowKey={(row) => row.id} rowHref={(row) => `/admin/packages/${row.id}`} empty="No packages match." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

export default function PackagesPage() {
  return <RequirePermission permission="catalog.read"><Packages /></RequirePermission>;
}

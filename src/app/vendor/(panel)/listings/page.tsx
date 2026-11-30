"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Plus } from "lucide-react";
import { usePartner } from "@/components/partner/shell";
import { Badge, DataTable, PageHeader, humanize, money, type Column } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { partnerApi } from "@/lib/partner-api";

interface Row { id: string; name: string; type: string; city: string; status: string; rooms: number; fromPrice: number | null }

const columns: Column<Row>[] = [
  { key: "name", label: "Listing", render: (row) => <><span className="block">{row.name}</span><span className="text-xs font-normal text-ink-muted">{humanize(row.type)} · {row.city}</span></> },
  { key: "status", label: "Status", render: (row) => <Badge>{row.status}</Badge> },
  { key: "rooms", label: "Room types", className: "text-right" },
  { key: "fromPrice", label: "From / night", className: "text-right", render: (row) => money(row.fromPrice) },
];

export default function Listings() {
  const { approved } = usePartner();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["vendor-listings"], queryFn: () => partnerApi<Row[]>("/vendor/properties") });
  return (
    <>
      <PageHeader title="My listings" description="Your hotels, villas and resorts. New listings go live after our team approves them." actions={approved && <Button asChild><Link href="/vendor/listings/new"><Plus /> Add a listing</Link></Button>} />
      <DataTable columns={columns} rows={data} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.id} rowHref={(row) => `/vendor/listings/${row.id}`} empty={approved ? "No listings yet. Add your first one." : "You can add listings once your account is approved."} />
    </>
  );
}

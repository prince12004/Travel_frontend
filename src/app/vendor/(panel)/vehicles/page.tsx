"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Plus } from "lucide-react";
import { usePartner } from "@/components/partner/shell";
import { Badge, DataTable, PageHeader, money, type Column } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { partnerApi } from "@/lib/partner-api";

interface Row { id: string; name: string; code: string; category: string; seats: number; status: string; perDay: number | null }

const columns: Column<Row>[] = [
  { key: "name", label: "Vehicle", render: (row) => <><span className="block">{row.name}</span><span className="text-xs font-normal text-ink-muted">{row.category} · {row.seats} seats</span></> },
  { key: "status", label: "Status", render: (row) => <Badge>{row.status}</Badge> },
  { key: "perDay", label: "Per day", className: "text-right", render: (row) => money(row.perDay) },
];

export default function Vehicles() {
  const { approved } = usePartner();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["vendor-vehicles"], queryFn: () => partnerApi<Row[]>("/vendor/vehicles") });
  return (
    <>
      <PageHeader title="My vehicles" description="Cars and coaches with driver, offered in custom holiday packages. New vehicles go live after our team approves them." actions={approved && <Button asChild><Link href="/vendor/vehicles/new"><Plus /> Add a vehicle</Link></Button>} />
      <DataTable columns={columns} rows={data} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.id} rowHref={(row) => `/vendor/vehicles/${row.id}`} empty={approved ? "No vehicles yet. Add your first one." : "You can add vehicles once your account is approved."} />
    </>
  );
}

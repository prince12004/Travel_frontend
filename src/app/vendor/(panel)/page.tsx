"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePartner } from "@/components/partner/shell";
import { ErrorState, PageHeader, Spinner, StatTile, money } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { partnerApi } from "@/lib/partner-api";

interface Dashboard { kycStatus: string; listings: { status: string; count: number }[]; vehicles: { status: string; count: number }[]; reservations: { status: string; count: number }[]; earnings: { unsettled: number; settled: number; paidOut: number } }

export default function VendorDashboard() {
  const { me, approved } = usePartner();
  const { data, error, refetch } = useQuery({ queryKey: ["vendor-dashboard"], queryFn: () => partnerApi<Dashboard>("/vendor/dashboard") });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Spinner />;
  const listings = (status?: string) => data.listings.filter((row) => !status || row.status === status).reduce((sum, row) => sum + row.count, 0);
  const requested = data.reservations.find((row) => row.status === "REQUESTED")?.count ?? 0;
  return (
    <>
      <PageHeader title={`Welcome, ${me.user.name.split(" ")[0]}`} description={me.profile.businessName} actions={approved && <Button asChild><Link href="/vendor/listings/new">Add a listing</Link></Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Reservations to answer" value={requested} href="/vendor/reservations" hint="Accept or decline each new booking" />
        <StatTile label="Live listings" value={listings("PUBLISHED") + data.vehicles.filter((row) => row.status === "PUBLISHED").reduce((sum, row) => sum + row.count, 0)} href="/vendor/listings" hint={`${listings()} stays · ${data.vehicles.reduce((sum, row) => sum + row.count, 0)} vehicles · ${listings("PENDING_APPROVAL") + data.vehicles.filter((row) => row.status === "PENDING_APPROVAL").reduce((sum, row) => sum + row.count, 0)} awaiting approval`} />
        <StatTile label="Earnings due" value={money(data.earnings.unsettled)} href="/vendor/earnings" hint="Paid out in the next payout" />
        <StatTile label="Paid out" value={money(data.earnings.paidOut)} href="/vendor/earnings" />
      </div>
    </>
  );
}

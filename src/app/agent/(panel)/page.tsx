"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePartner } from "@/components/partner/shell";
import { Badge, Card, DataTable, ErrorState, PageHeader, Spinner, StatTile, money, when } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { partnerApi } from "@/lib/partner-api";

interface Dashboard {
  kycStatus: string;
  wallet: number;
  bookings: { status: string; count: number; value: number }[];
  commission: { earned: number; pending: number };
  quotations: { status: string; count: number }[];
  recent: { reference: string; title: string; status: string; totalAmount: number; contactName: string; createdAt: string }[];
}

export default function AgentDashboard() {
  const { me, approved } = usePartner();
  const { data, error, refetch } = useQuery({ queryKey: ["agent-dashboard"], queryFn: () => partnerApi<Dashboard>("/agent/dashboard") });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Spinner />;
  const count = (statuses: string[]) => data.bookings.filter((row) => statuses.includes(row.status)).reduce((sum, row) => sum + row.count, 0);
  const sales = data.bookings.filter((row) => ["PAID", "SUPPLIER_PENDING", "CONFIRMED"].includes(row.status)).reduce((sum, row) => sum + row.value, 0);
  const openQuotes = data.quotations.filter((row) => ["DRAFT", "SENT", "ACCEPTED"].includes(row.status)).reduce((sum, row) => sum + row.count, 0);
  return (
    <>
      <PageHeader title={`Welcome, ${me.user.name.split(" ")[0]}`} description={me.profile.businessName} actions={approved && <><Button variant="outline" asChild><Link href="/agent/marketplace">Browse marketplace</Link></Button><Button asChild><Link href="/agent/quotations/new">New quotation</Link></Button></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatTile label="Wallet balance" value={money(data.wallet)} href="/agent/wallet" hint="Pay for bookings instantly" />
        <StatTile label="Commission earned" value={money(data.commission.earned)} href="/agent/commissions" hint="Paid into your wallet" />
        <StatTile label="Commission pending" value={money(data.commission.pending)} href="/agent/commissions" hint="Paid after confirmation" />
        <StatTile label="Confirmed sales" value={money(sales)} href="/agent/bookings" hint={`${count(["CONFIRMED"])} confirmed, ${count(["PAID", "SUPPLIER_PENDING"])} awaiting supplier`} />
        <StatTile label="Open quotations" value={openQuotes} href="/agent/quotations" hint={`${count(["PENDING_PAYMENT"])} bookings awaiting payment`} />
      </div>
      <Card title="Recent bookings" className="mt-6" actions={<Link href="/agent/bookings" className="text-sm font-semibold text-brand hover:underline">All bookings</Link>}>
        <DataTable
          rows={data.recent}
          rowKey={(row) => row.reference}
          rowHref={(row) => `/agent/bookings/${row.reference}`}
          empty="No bookings yet. Start from the marketplace or a quotation."
          columns={[
            { key: "reference", label: "Reference" },
            { key: "title", label: "Booking", render: (row) => <><span className="block font-medium">{row.title}</span><span className="text-xs text-ink-muted">{row.contactName}</span></> },
            { key: "status", label: "Status", render: (row) => <Badge>{row.status}</Badge> },
            { key: "totalAmount", label: "Amount", className: "text-right", render: (row) => money(row.totalAmount) },
            { key: "createdAt", label: "Booked", render: (row) => when(row.createdAt) },
          ]}
        />
      </Card>
    </>
  );
}

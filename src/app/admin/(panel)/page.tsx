"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { BarChart, BarList } from "@/components/admin/charts";
import { RequirePermission } from "@/components/admin/shell";
import { Badge, Card, DateRange, ErrorState, humanize, money, PageHeader, Spinner, StatTile, when } from "@/components/admin/ui";
import { adminApi, qs } from "@/lib/admin-api";

interface Dashboard {
  range: { from: string; to: string };
  totals: Record<string, number>;
  bookingStatus: { status: string; count: number; value: number }[];
  channel: { channel: string; count: number; value: number }[];
  monthly: { month: string; revenue: number; bookings: number }[];
  daily: { day: string; bookings: number; value: number }[];
  destinations: { name: string; bookings: number }[];
  packages: { label: string; bookings: number }[];
  recentBookings: { reference: string; title: string; status: string; totalAmount: number; createdAt: string; contactName: string }[];
  recentLeads: { id: string; reference: string; name: string; type: string; status: string; createdAt: string }[];
  activity: { id: string; action: string; entity: string; at: string; by: string }[];
}

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
const monthLabel = (month: string) => new Date(`${month}-01T00:00:00Z`).toLocaleString("en-IN", { month: "short", timeZone: "UTC" });
const compact = (value: number) => (value >= 100_000 ? `₹${(value / 100_000).toFixed(value >= 1_000_000 ? 0 : 1)}L` : value >= 1000 ? `₹${Math.round(value / 1000)}k` : `₹${value}`);

function DashboardBody() {
  const [range, setRange] = useState({ from: daysAgo(29), to: today() });
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["dashboard", range], queryFn: () => adminApi<Dashboard>(`/admin/dashboard${qs(range)}`) });

  return (
    <>
      <PageHeader title="Dashboard" description="Live figures from bookings, payments and enquiries." actions={<DateRange from={range.from} to={range.to} onChange={setRange} />} />
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> : isLoading || !data ? <Spinner /> : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
            <StatTile label="Revenue (net)" value={money(data.totals.revenue)} hint={`${money(data.totals.grossRevenue)} collected · ${money(data.totals.refunds)} refunded`} href="/admin/finance" />
            <StatTile label="Bookings" value={data.totals.bookings} hint="In this period" href="/admin/bookings" />
            <StatTile label="Pending" value={data.totals.pendingBookings} hint="Awaiting payment or supplier" href="/admin/bookings?status=PENDING_PAYMENT" />
            <StatTile label="Confirmed" value={data.totals.confirmedBookings} href="/admin/bookings?status=CONFIRMED" />
            <StatTile label="Cancelled" value={data.totals.cancelledBookings} href="/admin/bookings?status=CANCELLED" />
            <StatTile label="Pending payments" value={money(data.totals.pendingPayments)} hint={`${data.totals.pendingPaymentCount} bookings, all time`} />
            <StatTile label="Enquiries" value={data.totals.leads} hint={`${Math.round(data.totals.leadConversion * 100)}% converted · ${data.totals.dueFollowUps} follow-ups due`} href="/admin/leads" />
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
            <StatTile label="Customers" value={data.totals.customers} href="/admin/customers" />
            <StatTile label="Agents" value={data.totals.agents} href="/admin/agents" />
            <StatTile label="Vendors" value={data.totals.vendors} href="/admin/vendors" />
            <StatTile label="KYC to review" value={data.totals.pendingKyc} />
            <StatTile label="Agent commissions" value={money(data.totals.agentCommissions)} hint="In this period" />
            <StatTile label="Vendor payouts paid" value={money(data.totals.vendorPayoutsPaid)} hint="All time" />
            <StatTile label="Vendor earnings unsettled" value={money(data.totals.vendorPayoutsPending)} />
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <BarChart title="Monthly revenue" total="Captured payments, last 12 months" data={data.monthly.map((row) => ({ label: monthLabel(row.month), value: row.revenue }))} format={compact} />
            <BarChart title="Bookings per day" total={`${data.range.from} to ${data.range.to}`} data={data.daily.map((row) => ({ label: row.day.slice(5), value: row.bookings }))} tickEvery={Math.max(1, Math.ceil(data.daily.length / 8))} />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <BarList title="Popular destinations" total="By bookings" data={data.destinations.map((row) => ({ label: row.name, value: row.bookings }))} />
            <BarList title="Popular packages" total="By bookings" data={data.packages.map((row) => ({ label: row.label, value: row.bookings }))} />
            <BarList title="Booking status" total="Bookings in this period" data={data.bookingStatus.map((row) => ({ label: humanize(row.status), value: row.count }))} />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <Card title="B2C vs B2B">
              <dl className="grid grid-cols-2 gap-4">
                {["B2C", "B2B"].map((channel) => {
                  const row = data.channel.find((item) => item.channel === channel);
                  return <div key={channel}><dt className="text-xs font-semibold text-ink-muted">{channel === "B2C" ? "Direct customers" : "Agents (B2B)"}</dt><dd className="mt-1 text-2xl font-bold tabular-nums">{row?.count ?? 0}</dd><dd className="text-xs text-ink-muted">{money(row?.value ?? 0)}</dd></div>;
                })}
              </dl>
            </Card>
            <Card title="Recent bookings" actions={<Link href="/admin/bookings" className="text-sm font-semibold text-brand hover:underline">All</Link>}>
              <ul className="divide-y divide-line text-sm">
                {data.recentBookings.length === 0 && <li className="py-6 text-center text-ink-muted">No bookings yet.</li>}
                {data.recentBookings.map((row) => <li key={row.reference} className="flex items-center justify-between gap-2 py-2"><Link href={`/admin/bookings/${row.reference}`} className="min-w-0 hover:text-brand"><span className="block truncate font-semibold">{row.title}</span><span className="text-xs text-ink-muted">{row.reference} · {row.contactName}</span></Link><Badge>{row.status}</Badge></li>)}
              </ul>
            </Card>
            <Card title="Recent enquiries" actions={<Link href="/admin/leads" className="text-sm font-semibold text-brand hover:underline">All</Link>}>
              <ul className="divide-y divide-line text-sm">
                {data.recentLeads.length === 0 && <li className="py-6 text-center text-ink-muted">No enquiries yet.</li>}
                {data.recentLeads.map((row) => <li key={row.id} className="flex items-center justify-between gap-2 py-2"><Link href={`/admin/leads/${row.id}`} className="min-w-0 hover:text-brand"><span className="block truncate font-semibold">{row.name}</span><span className="text-xs text-ink-muted">{humanize(row.type)} · {when(row.createdAt)}</span></Link><Badge>{row.status}</Badge></li>)}
              </ul>
            </Card>
          </div>
          <Card title="Recent admin activity" actions={<Link href="/admin/audit" className="text-sm font-semibold text-brand hover:underline">Audit log</Link>}>
            <ul className="divide-y divide-line text-sm">
              {data.activity.length === 0 && <li className="py-6 text-center text-ink-muted">No activity yet.</li>}
              {data.activity.map((row) => <li key={row.id} className="flex flex-wrap justify-between gap-2 py-2"><span><strong>{row.by}</strong> · {humanize(row.action)}</span><span className="text-xs text-ink-muted">{when(row.at, true)}</span></li>)}
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}

export default function DashboardPage() {
  return <RequirePermission permission="dashboard.read"><DashboardBody /></RequirePermission>;
}

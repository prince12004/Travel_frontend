"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { inputClass } from "@/components/admin/fields";
import { RequirePermission } from "@/components/admin/shell";
import { ActionDialog, Badge, DataTable, FilterSelect, humanize, money, PageHeader, Pagination, SearchBox, StatTile, Tabs, Toolbar, useAdmin, useListState, when, type Column } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, qs, type Paged } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

type Tab = "payments" | "refunds" | "wallets" | "topups" | "ledger" | "commissions" | "payouts";

/** API path per tab (the top-ups endpoint is hyphenated). */
const endpoint = (tab: Tab) => (tab === "topups" ? "top-ups" : tab);
type Row = Record<string, unknown> & { id: string };

const ref = (row: Row) => {
  const booking = (row.booking ?? (row.payment as Row | undefined)?.booking) as { reference: string } | undefined;
  return booking ? <Link href={`/admin/bookings/${booking.reference}`} className="text-brand hover:underline">{booking.reference}</Link> : "—";
};

const COLUMNS: Record<Tab, Column<Row>[]> = {
  payments: [
    { key: "booking", label: "Booking", render: ref },
    { key: "provider", label: "Provider", render: (row) => <span className="capitalize">{String(row.provider)}</span> },
    { key: "providerOrderId", label: "Order / payment id", render: (row) => <span className="text-xs">{String(row.providerOrderId)}<br />{String(row.providerPaymentId ?? "")}</span> },
    { key: "status", label: "Status", render: (row) => <Badge>{String(row.status)}</Badge> },
    { key: "amount", label: "Amount", className: "text-right", render: (row) => money(row.amount as number) },
    { key: "createdAt", label: "Created", render: (row) => when(row.createdAt as string, true) },
  ],
  refunds: [
    { key: "booking", label: "Booking", render: ref },
    { key: "amount", label: "Amount", render: (row) => money(row.amount as number) },
    { key: "status", label: "Status", render: (row) => <Badge>{String(row.status)}</Badge> },
    { key: "providerRefundId", label: "Reference", render: (row) => String(row.providerRefundId ?? "—") },
    { key: "createdAt", label: "Opened", render: (row) => when(row.createdAt as string, true) },
  ],
  wallets: [
    { key: "name", label: "Holder", render: (row) => <><span className="block font-medium">{String(row.name ?? row.email)}</span><span className="text-xs text-ink-muted">{String(row.email)} · {(row.roles as string[]).join(", ")}</span></> },
    { key: "balance", label: "Balance", className: "text-right", render: (row) => <span className="font-semibold tabular-nums">{money(row.balance as number)}</span> },
  ],
  ledger: [
    { key: "createdAt", label: "When", render: (row) => when(row.createdAt as string, true) },
    { key: "email", label: "Wallet", render: (row) => String(row.email) },
    { key: "reason", label: "Reason", render: (row) => humanize(String(row.reason)) },
    { key: "reference", label: "Reference", render: (row) => String(row.reference ?? "—") },
    { key: "amount", label: "Amount", className: "text-right", render: (row) => <span className={cn("tabular-nums", row.kind === "DEBIT" ? "text-danger" : "text-brand")}>{row.kind === "DEBIT" ? "−" : "+"}{money(row.amount as number)}</span> },
    { key: "balanceAfter", label: "Balance after", className: "text-right", render: (row) => money(row.balanceAfter as number) },
  ],
  commissions: [
    { key: "booking", label: "Booking", render: ref },
    { key: "party", label: "Party", render: (row) => humanize(String(row.party)) },
    { key: "amount", label: "Amount", className: "text-right", render: (row) => money(row.amount as number) },
    { key: "settled", label: "Settled", render: (row) => (row.settled ? "Yes" : "No") },
    { key: "createdAt", label: "Recorded", render: (row) => when(row.createdAt as string) },
  ],
  topups: [
    { key: "agency", label: "Agent", render: (row) => <Link href={`/admin/agents/${String(row.agentId)}`} className="font-medium text-brand hover:underline">{String(row.agency)}</Link> },
    { key: "amount", label: "Amount", className: "text-right", render: (row) => <span className="font-semibold tabular-nums">{money(row.amount as number)}</span> },
    { key: "utr", label: "Bank reference (UTR)", render: (row) => <span className="font-mono text-xs">{String(row.utr)}</span> },
    { key: "paidOn", label: "Transferred on", render: (row) => when(row.paidOn as string) },
    { key: "status", label: "Status", render: (row) => <><Badge>{String(row.status)}</Badge>{row.note ? <span className="mt-1 block max-w-xs text-xs text-ink-muted">{String(row.note)}</span> : null}</> },
    { key: "createdAt", label: "Requested", render: (row) => when(row.createdAt as string, true) },
  ],
  payouts: [
    { key: "vendor", label: "Vendor", render: (row) => <Link href={`/admin/vendors/${String(row.vendorId)}`} className="text-brand hover:underline">{(row.vendor as { businessName: string }).businessName}</Link> },
    { key: "amount", label: "Amount", render: (row) => money(row.amount as number) },
    { key: "periodEnd", label: "Period", render: (row) => `${when(row.periodStart as string)} – ${when(row.periodEnd as string)}` },
    { key: "status", label: "Status", render: (row) => <Badge>{String(row.status)}</Badge> },
    { key: "utr", label: "UTR / note", render: (row) => String(row.utr ?? row.decisionNote ?? row.requestNote ?? "—") },
  ],
};

function Finance() {
  const router = useRouter();
  const search = useSearchParams();
  const tab = (search.get("tab") as Tab) || "payments";
  const { can, toast } = useAdmin();
  const client = useQueryClient();
  const list = useListState({ filters: { walletId: search.get("walletId") ?? "" } });
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-finance", tab, list.params], queryFn: () => adminApi<Paged<Row> & { summary?: { status: string; count: number; amount: number }[]; totals?: { party: string; settled: boolean; amount: number }[] }>(`/admin/finance/${endpoint(tab)}${qs(list.params)}`) });
  const [adjust, setAdjust] = useState<{ walletId: string; kind: "CREDIT" | "DEBIT"; amount: number; reason: string; reference: string } | null>(null);
  const [payout, setPayout] = useState<{ vendorId: string; periodEnd: string } | null>(null);
  const [paid, setPaid] = useState<{ id: string; utr: string } | null>(null);
  const [rejectPayout, setRejectPayout] = useState<{ id: string; note: string } | null>(null);
  const [topUp, setTopUp] = useState<{ id: string; amount: number; utr: string; decision: "APPROVED" | "REJECTED"; note: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const act = async (path: string, body: unknown, success: string, done: () => void) => {
    setBusy(true);
    try {
      await adminApi(path, { method: "POST", body });
      toast(success);
      done();
      await client.invalidateQueries({ queryKey: ["admin-finance"] });
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "That didn't work", "error");
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<Row>[] = [
    ...COLUMNS[tab],
    ...(tab === "wallets" && can("payments.write") ? [{ key: "adjust", label: "", render: (row: Row) => <div className="flex justify-end gap-2"><Link href={`/admin/finance?tab=ledger&walletId=${row.id}`} className="text-sm font-semibold text-brand hover:underline">Ledger</Link><button type="button" onClick={() => setAdjust({ walletId: row.id, kind: "CREDIT", amount: 0, reason: "ADJUSTMENT", reference: "" })} className="text-sm font-semibold text-brand hover:underline">Adjust</button></div> }] : []),
    ...(tab === "topups" && can("payments.write") ? [{ key: "decide", label: "", render: (row: Row) => (row.status === "PENDING" ? <div className="flex justify-end gap-3"><button type="button" onClick={() => setTopUp({ id: row.id, amount: row.amount as number, utr: String(row.utr), decision: "APPROVED", note: "" })} className="text-sm font-semibold text-brand hover:underline">Approve</button><button type="button" onClick={() => setTopUp({ id: row.id, amount: row.amount as number, utr: String(row.utr), decision: "REJECTED", note: "" })} className="text-sm font-semibold text-danger hover:underline">Reject</button></div> : null) }] : []),
    ...(tab === "payouts" && can("payments.write") ? [{ key: "markPaid", label: "", render: (row: Row) => (
      <div className="flex justify-end gap-3">
        {row.status === "REQUESTED" && <button type="button" onClick={() => void act(`/admin/finance/payouts/${row.id}/decision`, { approve: true }, "Withdrawal approved", () => undefined)} className="text-sm font-semibold text-brand hover:underline">Approve</button>}
        {row.status === "PENDING" && <button type="button" onClick={() => setPaid({ id: row.id, utr: "" })} className="text-sm font-semibold text-brand hover:underline">Mark paid</button>}
        {["REQUESTED", "PENDING"].includes(String(row.status)) && <button type="button" onClick={() => setRejectPayout({ id: row.id, note: "" })} className="text-sm font-semibold text-danger hover:underline">Reject</button>}
      </div>
    ) }] : []),
  ];

  return (
    <>
      <PageHeader title="Payments & ledger" description="Real gateway payments, refunds, wallets and commission records. Nothing here is simulated." actions={tab === "payouts" && can("payments.write") && <Button onClick={() => setPayout({ vendorId: "", periodEnd: new Date().toISOString().slice(0, 10) })}>Create payout</Button>} />
      <Tabs value={tab} onChange={(value) => router.replace(`/admin/finance?tab=${value}`)} tabs={[{ value: "payments", label: "Payments" }, { value: "refunds", label: "Refunds" }, { value: "wallets", label: "Wallets" }, { value: "topups", label: "Wallet top-ups" }, { value: "ledger", label: "Wallet ledger" }, { value: "commissions", label: "Commissions" }, { value: "payouts", label: "Vendor payouts" }]} />
      {data?.summary && <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">{data.summary.map((row) => <StatTile key={row.status} label={humanize(row.status)} value={money(row.amount)} hint={`${row.count} payments`} />)}</div>}
      {data?.totals && <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-6">{data.totals.map((row) => <StatTile key={`${row.party}${row.settled}`} label={`${humanize(row.party)} ${row.settled ? "settled" : "unsettled"}`} value={money(row.amount)} />)}</div>}
      <Toolbar>
        {(tab === "payments" || tab === "wallets") && <SearchBox value={list.input} onChange={list.setInput} placeholder={tab === "payments" ? "Booking, order or payment id" : "Holder name or email"} />}
        {tab === "payments" && <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={["CREATED", "CAPTURED", "FAILED", "REFUNDED"]} />}
        {tab === "refunds" && <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={["PENDING", "PROCESSED", "FAILED"]} />}
        {tab === "topups" && <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={["PENDING", "APPROVED", "REJECTED"]} />}
        {tab === "payouts" && <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={[{ value: "REQUESTED", label: "Requested by vendor" }, { value: "PENDING", label: "Approved, to transfer" }, { value: "PAID", label: "Paid" }, { value: "REJECTED", label: "Rejected" }]} />}
        {tab === "commissions" && <><FilterSelect label="Party" value={list.filters.party ?? ""} onChange={(value) => list.setFilter("party", value)} options={["PLATFORM", "VENDOR", "AGENT"]} /><FilterSelect label="Settled" value={list.filters.settled ?? ""} onChange={(value) => list.setFilter("settled", value)} options={[{ value: "true", label: "Yes" }, { value: "false", label: "No" }]} /></>}
        {tab === "ledger" && list.filters.walletId && <button type="button" onClick={() => list.setFilter("walletId", "")} className="text-sm font-semibold text-brand hover:underline">Show all wallets</button>}
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.id} empty="No records yet." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}

      <ActionDialog open={!!adjust} onOpenChange={(open) => !open && setAdjust(null)} title="Adjust wallet" description="Every adjustment is written to the ledger with your name. Debits can't take the balance below zero.">
        {adjust && (
          <form onSubmit={(event) => { event.preventDefault(); void act(`/admin/finance/wallets/${adjust.walletId}/adjust`, { ...adjust, idempotencyKey: `${adjust.walletId}:${adjust.reference}:${adjust.amount}:${adjust.kind}` }, "Wallet adjusted", () => setAdjust(null)); }} className="space-y-4">
            <div className="flex gap-4 text-sm">{(["CREDIT", "DEBIT"] as const).map((kind) => <label key={kind} className="flex items-center gap-2"><input type="radio" checked={adjust.kind === kind} onChange={() => setAdjust({ ...adjust, kind })} className="accent-[var(--brand)]" /> {humanize(kind)}</label>)}</div>
            <label className="block text-sm font-medium">Amount (₹)<input type="number" min={1} required value={adjust.amount || ""} onChange={(event) => setAdjust({ ...adjust, amount: Number(event.target.value) })} className={cn(inputClass, "h-10")} /></label>
            <label className="block text-sm font-medium">Reason<select aria-label="Reason" value={adjust.reason} onChange={(event) => setAdjust({ ...adjust, reason: event.target.value })} className={cn(inputClass, "h-10")}>{["ADJUSTMENT", "REFUND", "TOP_UP", "WITHDRAWAL"].map((reason) => <option key={reason} value={reason}>{humanize(reason)}</option>)}</select></label>
            <label className="block text-sm font-medium">Reference<input required minLength={3} value={adjust.reference} onChange={(event) => setAdjust({ ...adjust, reference: event.target.value })} placeholder="e.g. booking reference or bank UTR" className={cn(inputClass, "h-10")} /></label>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setAdjust(null)}>Cancel</Button><Button type="submit" disabled={busy}>Save</Button></div>
          </form>
        )}
      </ActionDialog>
      <ActionDialog open={!!payout} onOpenChange={(open) => !open && setPayout(null)} title="Create vendor payout" description="Bundles the vendor's unsettled earnings up to the chosen date into one payout to transfer.">
        {payout && (
          <form onSubmit={(event) => { event.preventDefault(); void act("/admin/finance/payouts", payout, "Payout created", () => setPayout(null)); }} className="space-y-4">
            <label className="block text-sm font-medium">Vendor<VendorPicker value={payout.vendorId} onChange={(vendorId) => setPayout({ ...payout, vendorId })} /></label>
            <label className="block text-sm font-medium">Include earnings up to<input type="date" required value={payout.periodEnd} onChange={(event) => setPayout({ ...payout, periodEnd: event.target.value })} className={cn(inputClass, "h-10")} /></label>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setPayout(null)}>Cancel</Button><Button type="submit" disabled={busy || !payout.vendorId}>Create payout</Button></div>
          </form>
        )}
      </ActionDialog>
      <ActionDialog open={!!topUp} onOpenChange={(open) => !open && setTopUp(null)} title={topUp?.decision === "APPROVED" ? "Approve top-up" : "Reject top-up"} description={topUp?.decision === "APPROVED" ? `Check that ${money(topUp?.amount ?? 0)} with reference ${topUp?.utr} has reached the bank account. Approving credits the agent's wallet.` : "The agent sees your note."}>
        {topUp && (
          <form onSubmit={(event) => { event.preventDefault(); void act(`/admin/finance/top-ups/${topUp.id}`, { decision: topUp.decision, note: topUp.note || undefined }, topUp.decision === "APPROVED" ? "Wallet credited" : "Top-up rejected", () => setTopUp(null)); }} className="space-y-4">
            <label className="block text-sm font-medium">{topUp.decision === "REJECTED" ? "Reason (required)" : "Note (optional)"}<textarea value={topUp.note} required={topUp.decision === "REJECTED"} onChange={(event) => setTopUp({ ...topUp, note: event.target.value })} rows={3} className={cn(inputClass, "py-2")} /></label>
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setTopUp(null)}>Cancel</Button><Button type="submit" disabled={busy}>{topUp.decision === "APPROVED" ? "Approve and credit" : "Reject"}</Button></div>
          </form>
        )}
      </ActionDialog>
      <ActionDialog open={!!rejectPayout} onOpenChange={(open) => !open && setRejectPayout(null)} title="Reject payout" description="The earnings go back to the vendor's balance, and they see your reason.">
        {rejectPayout && (
          <form onSubmit={(event) => { event.preventDefault(); void act(`/admin/finance/payouts/${rejectPayout.id}/decision`, { approve: false, note: rejectPayout.note }, "Payout rejected", () => setRejectPayout(null)); }} className="space-y-4">
            <label className="block text-sm font-medium">Reason (required)<textarea required minLength={3} value={rejectPayout.note} onChange={(event) => setRejectPayout({ ...rejectPayout, note: event.target.value })} rows={3} className={cn(inputClass, "py-2")} /></label>
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setRejectPayout(null)}>Cancel</Button><Button type="submit" disabled={busy} className="bg-danger hover:bg-danger/90">Reject</Button></div>
          </form>
        )}
      </ActionDialog>
      <ActionDialog open={!!paid} onOpenChange={(open) => !open && setPaid(null)} title="Mark payout as paid" description="Record the bank transfer reference after the money has been sent.">
        {paid && (
          <form onSubmit={(event) => { event.preventDefault(); void act(`/admin/finance/payouts/${paid.id}/paid`, { utr: paid.utr }, "Payout marked paid", () => setPaid(null)); }} className="space-y-4">
            <label className="block text-sm font-medium">Bank transfer reference (UTR)<input required minLength={4} value={paid.utr} onChange={(event) => setPaid({ ...paid, utr: event.target.value })} className={cn(inputClass, "h-10")} /></label>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setPaid(null)}>Cancel</Button><Button type="submit" disabled={busy}>Mark paid</Button></div>
          </form>
        )}
      </ActionDialog>
    </>
  );
}

function VendorPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { data } = useQuery({ queryKey: ["vendor-options"], queryFn: () => adminApi<Paged<{ userId: string; businessName: string }>>("/admin/vendors?pageSize=100") });
  return (
    <select required value={value} onChange={(event) => onChange(event.target.value)} className={cn(inputClass, "h-10")}>
      <option value="">{data?.items.length === 0 ? "No vendors yet" : "Choose…"}</option>
      {data?.items.map((vendor) => <option key={vendor.userId} value={vendor.userId}>{vendor.businessName}</option>)}
    </select>
  );
}

export default function FinancePage() {
  return <RequirePermission permission="payments.read"><Suspense><Finance /></Suspense></RequirePermission>;
}



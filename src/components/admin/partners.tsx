"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { adminApi, adminDownload, qs, type Paged } from "@/lib/admin-api";
import { cn } from "@/lib/utils";
import { inputClass } from "./fields";
import { ActionDialog, Badge, Card, DataTable, ErrorState, FilterSelect, humanize, KeyValues, money, PageHeader, Pagination, SearchBox, Spinner, Toolbar, useAdmin, useListState, when, type Column } from "./ui";

const KYC = ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "RESUBMISSION_REQUIRED"];

interface PartnerRow { userId: string; email: string; kycStatus: string; suspended: boolean; createdAt: string; agencyName?: string; ownerName?: string; walletBalance?: number; defaultMarginPc?: number; businessName?: string; type?: string; listings?: number }

export function PartnerList({ kind }: { kind: "agent" | "vendor" }) {
  const list = useListState();
  const path = kind === "agent" ? "agents" : "vendors";
  const { data, isLoading, error, refetch } = useQuery({ queryKey: [`admin-${path}`, list.params], queryFn: () => adminApi<Paged<PartnerRow>>(`/admin/${path}${qs({ ...list.params, kyc: list.filters.kyc })}`) });
  const columns: Column<PartnerRow>[] = kind === "agent"
    ? [
        { key: "agencyName", label: "Agency", render: (row) => <><span className="block font-medium">{row.agencyName}</span><span className="text-xs text-ink-muted">{row.ownerName} · {row.email}</span></> },
        { key: "kycStatus", label: "KYC", render: (row) => <div className="flex flex-col items-start gap-1"><Badge>{row.kycStatus}</Badge>{row.suspended && <Badge tone="bad">Suspended</Badge>}</div> },
        { key: "defaultMarginPc", label: "Margin", render: (row) => `${row.defaultMarginPc ?? 0}%` },
        { key: "walletBalance", label: "Wallet", className: "text-right", render: (row) => money(row.walletBalance ?? 0) },
        { key: "createdAt", label: "Applied", render: (row) => when(row.createdAt) },
      ]
    : [
        { key: "businessName", label: "Vendor", render: (row) => <><span className="block font-medium">{row.businessName}</span><span className="text-xs text-ink-muted">{row.email}</span></> },
        { key: "type", label: "Type" },
        { key: "kycStatus", label: "KYC", render: (row) => <div className="flex flex-col items-start gap-1"><Badge>{row.kycStatus}</Badge>{row.suspended && <Badge tone="bad">Suspended</Badge>}</div> },
        { key: "listings", label: "Listings", className: "text-right" },
        { key: "createdAt", label: "Applied", render: (row) => when(row.createdAt) },
      ];
  return (
    <>
      <PageHeader title={kind === "agent" ? "Agents" : "Vendors"} description={kind === "agent" ? "Travel agents who resell through the B2B marketplace. Applications arrive from the agent portal." : "Hotels, villas, resorts and transport operators listing their inventory. Applications arrive from the vendor portal."} />
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder={kind === "agent" ? "Agency, owner or email" : "Business or email"} />
        <FilterSelect label="KYC" value={list.filters.kyc ?? ""} onChange={(value) => list.setFilter("kyc", value)} options={KYC} />
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.userId} rowHref={(row) => `/admin/${path}/${row.userId}`} empty={list.q || list.filters.kyc ? "No matches." : `No ${path} yet. They appear here when they register.`} />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

interface Kyc { id: string; status: string; reviewNote: string | null; submittedAt: string; reviewedAt: string | null; documents: { id: string; docType: string; mimeType: string; sizeBytes: number }[] }

function KycPanel({ kind, userId, kyc, onDecided }: { kind: "agent" | "vendor"; userId: string; kyc: Kyc[]; onDecided: (value: unknown) => void }) {
  const { can, toast } = useAdmin();
  const [decision, setDecision] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const latest = kyc[0];
  const writable = can(kind === "agent" ? "agents.write" : "vendors.write");
  const decide = async () => {
    setBusy(true);
    try {
      onDecided(await adminApi(`/admin/${kind}s/${userId}/kyc`, { method: "POST", body: { decision, note: note || undefined } }));
      toast("KYC decision saved");
      setDecision(null);
      setNote("");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't save", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="KYC verification">
      {!latest ? <p className="text-sm text-ink-muted">No documents submitted yet.</p> : (
        <>
          <p className="text-sm">Latest submission {when(latest.submittedAt, true)} <Badge>{latest.status}</Badge></p>
          {latest.reviewNote && <p className="mt-2 rounded-md bg-surface p-3 text-sm">{latest.reviewNote}</p>}
          <ul className="mt-3 space-y-2">
            {latest.documents.map((document) => (
              <li key={document.id}><button type="button" onClick={() => adminDownload(`/admin/kyc-documents/${document.id}`, document.docType, true).catch((failure) => toast(failure instanceof Error ? failure.message : "Couldn't open", "error"))} className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline"><FileText className="size-4" /> {humanize(document.docType)} <span className="font-normal text-ink-muted">({Math.round(document.sizeBytes / 1024)} KB)</span></button></li>
            ))}
          </ul>
          {writable && (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setDecision("APPROVED")}>Approve</Button>
              <Button size="sm" variant="outline" onClick={() => setDecision("RESUBMISSION_REQUIRED")}>Ask for changes</Button>
              <Button size="sm" variant="outline" onClick={() => setDecision("UNDER_REVIEW")}>Mark under review</Button>
              <Button size="sm" variant="ghost" className="text-danger" onClick={() => setDecision("REJECTED")}>Reject</Button>
            </div>
          )}
        </>
      )}
      <ActionDialog open={!!decision} onOpenChange={(open) => !open && setDecision(null)} title={decision ? humanize(decision) : ""} description={decision === "APPROVED" ? "Grants access to the marketplace and booking tools." : "The applicant sees this note."}>
        <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} placeholder={decision === "APPROVED" ? "Note (optional)" : "What needs to change? (required)"} className={cn(inputClass, "py-2")} aria-label="Note" />
        <div className="mt-4 flex justify-end gap-2"><Button variant="ghost" onClick={() => setDecision(null)}>Cancel</Button><Button onClick={decide} disabled={busy}>{busy && <Loader2 className="animate-spin" />}Save decision</Button></div>
      </ActionDialog>
    </Card>
  );
}

interface AgentDetail {
  userId: string; agencyName: string; ownerName: string; address: string; pan: string | null; gstin: string | null; kycStatus: string; suspended: boolean; defaultMarginPc: number; createdAt: string;
  user: { email: string; mobile: string | null; wallet: { id: string; balance: number; entries: { id: string; kind: string; reason: string; amount: number; balanceAfter: number; reference: string | null; createdAt: string }[] } | null };
  bookings: { reference: string; title: string; status: string; totalAmount: number; createdAt: string }[];
  performance: { byStatus: { status: string; count: number; value: number }[]; commission: number; customers: number; quotations: number };
  kyc: Kyc[];
}

interface VendorDetail {
  userId: string; businessName: string; address: string; pan: string | null; gstin: string | null; kycStatus: string; suspended: boolean; createdAt: string; vendorType: { name: string };
  user: { email: string; mobile: string | null };
  properties: { id: string; slug: string; name: string; type: string; status: string }[];
  vehicles: { id: string; code: string; name: string; status: string }[];
  payouts: { id: string; amount: number; status: string; utr: string | null; periodEnd: string; createdAt: string }[];
  reservations: { id: string; status: string; booking: { reference: string; title: string; status: string; totalAmount: number } }[];
  earnings: number; unsettled: number; commissionPercent: number | null;
  kyc: Kyc[];
}

export function PartnerDetail({ kind, id }: { kind: "agent" | "vendor"; id: string }) {
  const { can, toast } = useAdmin();
  const client = useQueryClient();
  const key = [`admin-${kind}`, id];
  const { data, isLoading, error, refetch } = useQuery({ queryKey: key, queryFn: () => adminApi<AgentDetail | VendorDetail>(`/admin/${kind}s/${id}`) });
  const [percent, setPercent] = useState<string>("");
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (isLoading || !data) return <Spinner />;
  const set = (value: unknown) => client.setQueryData(key, value);
  const writable = can(kind === "agent" ? "agents.write" : "vendors.write");
  const action = async (path: string, body?: unknown, success = "Saved") => {
    try {
      set(await adminApi(`/admin/${kind}s/${id}/${path}`, { method: "POST", body: body ?? {} }));
      toast(success);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "That didn't work", "error");
    }
  };
  const suspendButton = writable && <Button variant="outline" onClick={() => action(data.suspended ? "reactivate" : "suspend", undefined, data.suspended ? "Reactivated" : "Suspended and signed out")}>{data.suspended ? "Reactivate" : "Suspend"}</Button>;

  if (kind === "agent") {
    const agent = data as AgentDetail;
    return (
      <>
        <PageHeader title={agent.agencyName} description={<span className="flex items-center gap-2">{agent.ownerName} · {agent.user.email} <Badge>{agent.kycStatus}</Badge>{agent.suspended && <Badge tone="bad">Suspended</Badge>}</span>} back={{ href: "/admin/agents", label: "Agents" }} actions={suspendButton} />
        <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <Card title="Business"><KeyValues items={[["Address", agent.address], ["PAN", agent.pan], ["GSTIN", agent.gstin], ["Mobile", agent.user.mobile], ["Applied", when(agent.createdAt)], ["Customers / quotations", `${agent.performance.customers} / ${agent.performance.quotations}`]]} /></Card>
            <Card title="Bookings">
              {agent.bookings.length ? <ul className="divide-y divide-line text-sm">{agent.bookings.map((row) => <li key={row.reference} className="flex items-center justify-between gap-3 py-2"><Link href={`/admin/bookings/${row.reference}`} className="hover:text-brand">{row.reference} · {row.title}</Link><span className="flex items-center gap-2">{money(row.totalAmount)} <Badge>{row.status}</Badge></span></li>)}</ul> : <p className="text-sm text-ink-muted">No bookings yet.</p>}
            </Card>
            <Card title="Wallet" actions={agent.user.wallet && <Link href={`/admin/finance?tab=ledger&walletId=${agent.user.wallet.id}`} className="text-sm font-semibold text-brand hover:underline">Full ledger</Link>}>
              <p className="text-2xl font-bold tabular-nums">{money(agent.user.wallet?.balance ?? 0)}</p>
              <ul className="mt-3 divide-y divide-line text-sm">{agent.user.wallet?.entries.map((entry) => <li key={entry.id} className="flex justify-between gap-3 py-2"><span>{humanize(entry.reason)} · {entry.reference}</span><span className={cn("tabular-nums", entry.kind === "DEBIT" ? "text-danger" : "text-brand")}>{entry.kind === "DEBIT" ? "−" : "+"}{money(entry.amount)}</span></li>)}</ul>
            </Card>
          </div>
          <div className="space-y-6">
            <KycPanel kind="agent" userId={id} kyc={agent.kyc} onDecided={set} />
            <Card title="Performance">
              <ul className="space-y-1 text-sm">{agent.performance.byStatus.map((row) => <li key={row.status} className="flex justify-between"><span>{humanize(row.status)}</span><span className="tabular-nums">{row.count} · {money(row.value)}</span></li>)}{!agent.performance.byStatus.length && <li className="text-ink-muted">No bookings yet.</li>}</ul>
              <p className="mt-3 border-t border-line pt-3 text-sm">Commission earned: <strong>{money(agent.performance.commission)}</strong></p>
              {can("payments.write") && <Button size="sm" variant="outline" className="mt-3" onClick={async () => {
                try {
                  const result = await adminApi<{ amount: number; bookings: number }>(`/admin/agents/${id}/settle-commission`, { method: "POST" });
                  toast(`${money(result.amount)} for ${result.bookings} confirmed booking${result.bookings === 1 ? "" : "s"} paid into the wallet`);
                  await refetch();
                } catch (failure) {
                  toast(failure instanceof Error ? failure.message : "That didn't work", "error");
                }
              }}>Pay due commission to wallet</Button>}
            </Card>
            {writable && (
              <Card title="Default resale margin">
                <form onSubmit={(event) => { event.preventDefault(); void action("margin", { percent: Number(percent || agent.defaultMarginPc) }, "Margin updated"); }} className="flex items-end gap-2">
                  <label className="flex-1 text-sm font-medium">Percent<input type="number" min={0} max={100} step="0.5" defaultValue={agent.defaultMarginPc} onChange={(event) => setPercent(event.target.value)} className={cn(inputClass, "h-10")} /></label>
                  <Button type="submit">Save</Button>
                </form>
              </Card>
            )}
          </div>
        </div>
      </>
    );
  }

  const vendor = data as VendorDetail;
  return (
    <>
      <PageHeader title={vendor.businessName} description={<span className="flex items-center gap-2">{vendor.vendorType.name} · {vendor.user.email} <Badge>{vendor.kycStatus}</Badge>{vendor.suspended && <Badge tone="bad">Suspended</Badge>}</span>} back={{ href: "/admin/vendors", label: "Vendors" }} actions={suspendButton} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card title="Business"><KeyValues items={[["Address", vendor.address], ["PAN", vendor.pan], ["GSTIN", vendor.gstin], ["Mobile", vendor.user.mobile], ["Applied", when(vendor.createdAt)]]} /></Card>
          <Card title="Listings">
            {vendor.properties.length + vendor.vehicles.length === 0 ? <p className="text-sm text-ink-muted">No listings yet.</p> : (
              <ul className="divide-y divide-line text-sm">
                {vendor.properties.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2"><Link href={`/admin/properties/${row.id}`} className="hover:text-brand">{row.name} <span className="text-xs text-ink-muted">({humanize(row.type)})</span></Link><Badge>{row.status}</Badge></li>)}
                {vendor.vehicles.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2"><Link href={`/admin/content/vehicles/${row.id}`} className="hover:text-brand">{row.name} <span className="text-xs text-ink-muted">(vehicle)</span></Link><Badge>{row.status}</Badge></li>)}
              </ul>
            )}
          </Card>
          <Card title="Reservations">
            {vendor.reservations.length ? <ul className="divide-y divide-line text-sm">{vendor.reservations.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2"><Link href={`/admin/bookings/${row.booking.reference}`} className="hover:text-brand">{row.booking.reference} · {row.booking.title}</Link><Badge>{row.status}</Badge></li>)}</ul> : <p className="text-sm text-ink-muted">No reservations yet.</p>}
          </Card>
        </div>
        <div className="space-y-6">
          <KycPanel kind="vendor" userId={id} kyc={vendor.kyc} onDecided={set} />
          <Card title="Earnings" actions={<Link href="/admin/finance?tab=payouts" className="text-sm font-semibold text-brand hover:underline">Payouts</Link>}>
            <KeyValues items={[["Total earned", money(vendor.earnings)], ["Not yet paid out", money(vendor.unsettled)]]} />
            <ul className="mt-4 divide-y divide-line border-t border-line text-sm">{vendor.payouts.map((payout) => <li key={payout.id} className="flex justify-between gap-2 py-2"><span>{when(payout.periodEnd)}{payout.utr ? ` · UTR ${payout.utr}` : ""}</span><span className="flex items-center gap-2">{money(payout.amount)} <Badge>{payout.status}</Badge></span></li>)}</ul>
          </Card>
          {can("payments.write") && (
            <Card title="Platform commission">
              <p className="mb-2 text-sm text-ink-muted">{vendor.commissionPercent === null ? "Uses the standard commission rules." : `Overridden to ${vendor.commissionPercent}% for this vendor.`}</p>
              <form onSubmit={(event) => { event.preventDefault(); if (percent) void action("commission", { percent: Number(percent) }, "Commission updated"); }} className="flex items-end gap-2">
                <label className="flex-1 text-sm font-medium">Percent<input type="number" min={0} max={100} step="0.5" defaultValue={vendor.commissionPercent ?? ""} onChange={(event) => setPercent(event.target.value)} className={cn(inputClass, "h-10")} /></label>
                <Button type="submit">Save</Button>
              </form>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

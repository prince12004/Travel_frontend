"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { TextAreaBox } from "@/components/admin/editors";
import { ActionDialog, Badge, Card, DataTable, ErrorState, PageHeader, Pagination, Spinner, StatTile, money, useAdmin, useListState, when, type Column } from "@/components/admin/ui";
import { usePartner } from "@/components/partner/shell";
import { Button } from "@/components/ui/button";
import { partnerApi, partnerDownload, qs, type Paged } from "@/lib/partner-api";
import { inputClass } from "@/components/admin/fields";

interface Row { id: string; amount: number; settled: boolean; createdAt: string; booking: { reference: string; title: string; status: string; travelStart: string | null } }
interface Payout { id: string; amount: number; status: string; periodStart: string; periodEnd: string; utr: string | null; requestNote: string | null; decisionNote: string | null; createdAt: string }
const PAYOUT_LABEL: Record<string, string> = { REQUESTED: "Requested", PENDING: "Approved, transfer pending", PAID: "Paid", REJECTED: "Not approved", FAILED: "Failed" };
type Data = Paged<Row> & { totals: { unsettled: number; settled: number }; payouts: Payout[] };

const columns: Column<Row>[] = [
  { key: "booking", label: "Booking", render: (row) => <><span className="block font-medium">{row.booking.reference}</span><span className="text-xs text-ink-muted">{row.booking.title}</span></> },
  { key: "travelStart", label: "Check-in", render: (row) => when(row.booking.travelStart) },
  { key: "status", label: "Booking status", render: (row) => <Badge>{row.booking.status}</Badge> },
  { key: "amount", label: "Your earning", className: "text-right", render: (row) => money(row.amount) },
  { key: "settled", label: "Payout", render: (row) => <Badge tone={row.settled ? "good" : "warn"}>{row.settled ? "INCLUDED" : "DUE"}</Badge> },
];

export default function Earnings() {
  const list = useListState();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["vendor-earnings", list.params], queryFn: () => partnerApi<Data>(`/vendor/earnings${qs(list.params)}`) });
  const { toast } = useAdmin();
  const { approved } = usePartner();
  const [requesting, setRequesting] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const [period, setPeriod] = useState({ from: new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10), to: today });
  const statement = () => partnerDownload(`/vendor/earnings/statement${qs(period)}`, `earnings-${period.from}-to-${period.to}.pdf`).catch((failure) => toast(failure instanceof Error ? failure.message : "Couldn't download the statement", "error"));
  const request = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await partnerApi("/vendor/payouts/request", { method: "POST", body: { note: note.trim() || undefined } });
      toast("Withdrawal requested. We'll notify you when it's approved.");
      setRequesting(false); setNote("");
      await refetch();
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't request a withdrawal", "error");
    } finally {
      setBusy(false);
    }
  };
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Spinner />;
  return (
    <>
      <PageHeader title="Earnings & payouts" description="Your share of each paid booking, after the platform commission. Payouts go to the bank account on your profile." actions={approved && <Button onClick={() => setRequesting(true)} disabled={data.totals.unsettled <= 0 || data.payouts.some((payout) => ["REQUESTED", "PENDING"].includes(payout.status))}>Request withdrawal</Button>} />
      <ActionDialog open={requesting} onOpenChange={setRequesting} title="Request withdrawal" description={`Withdraw ${money(data.totals.unsettled)} due from active bookings to your bank account. Our finance team reviews requests within 2 working days.`}>
        <form onSubmit={request} className="space-y-4">
          <TextAreaBox label="Note for our team (optional)" value={note} onChange={setNote} rows={2} />
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setRequesting(false)}>Cancel</Button><Button type="submit" disabled={busy}>Request withdrawal</Button></div>
        </form>
      </ActionDialog>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatTile label="Due for payout" value={money(data.totals.unsettled)} />
        <StatTile label="Included in payouts" value={money(data.totals.settled)} />
        <StatTile label="Paid out" value={money(data.payouts.filter((payout) => payout.status === "PAID").reduce((sum, payout) => sum + payout.amount, 0))} />
      </div>
      <div className="mb-6 flex flex-wrap items-end gap-3 rounded-lg bg-canvas p-4 shadow-card">
        <label className="text-sm font-medium">From<input type="date" value={period.from} max={period.to} onChange={(event) => setPeriod({ ...period, from: event.target.value })} className={`${inputClass} h-10`} /></label>
        <label className="text-sm font-medium">To<input type="date" value={period.to} min={period.from} max={today} onChange={(event) => setPeriod({ ...period, to: event.target.value })} className={`${inputClass} h-10`} /></label>
        <Button variant="outline" onClick={statement}>Download statement (PDF)</Button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0">
          <DataTable columns={columns} rows={data.items} loading={isLoading} rowKey={(row) => row.id} empty="No earnings yet." />
          <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />
        </div>
        <Card title="Payouts">
          {!data.payouts.length ? <p className="text-sm text-ink-muted">No payouts yet.</p> : (
            <ul className="divide-y divide-line text-sm">
              {data.payouts.map((payout) => (
                <li key={payout.id} className="py-2.5">
                  <div className="flex items-center justify-between"><span className="font-semibold tabular-nums">{money(payout.amount)}</span><Badge tone={payout.status === "PAID" ? "good" : payout.status === "REJECTED" ? "bad" : "warn"}>{PAYOUT_LABEL[payout.status] ?? payout.status}</Badge></div>
                  <p className="text-xs text-ink-muted">{when(payout.periodStart)} – {when(payout.periodEnd)}{payout.utr ? ` · UTR ${payout.utr}` : ""}</p>
                  {payout.status === "REJECTED" && payout.decisionNote && <p className="text-xs text-danger">{payout.decisionNote}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

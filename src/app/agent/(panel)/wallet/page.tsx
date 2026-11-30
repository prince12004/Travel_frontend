"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { TextBox } from "@/components/admin/editors";
import { ActionDialog, Badge, Card, DataTable, ErrorState, PageHeader, Pagination, Spinner, money, humanize, useAdmin, when, type Column } from "@/components/admin/ui";
import { usePartner } from "@/components/partner/shell";
import { Button } from "@/components/ui/button";
import { partnerApi, qs } from "@/lib/partner-api";

interface Entry { id: string; kind: "CREDIT" | "DEBIT"; reason: string; amount: number; balanceAfter: number; reference: string | null; createdAt: string }
interface TopUp { id: string; amount: number; utr: string; paidOn: string; status: string; note: string | null; createdAt: string }
interface WalletData { balance: number; items: Entry[]; total: number; page: number; pageSize: number; topUps: TopUp[]; bank: { accountName: string; bankName: string; accountNumber: string; ifsc: string; instructions: string } | null }

const columns: Column<Entry>[] = [
  { key: "createdAt", label: "When", render: (row) => when(row.createdAt, true) },
  { key: "reason", label: "Type", render: (row) => humanize(row.reason) },
  { key: "reference", label: "Reference", render: (row) => row.reference ?? "—" },
  { key: "amount", label: "Amount", className: "text-right", render: (row) => <span className={row.kind === "CREDIT" ? "text-brand" : ""}>{row.kind === "CREDIT" ? "+" : "−"}{money(row.amount)}</span> },
  { key: "balanceAfter", label: "Balance", className: "text-right", render: (row) => money(row.balanceAfter) },
];

export default function WalletPage() {
  const { approved } = usePartner();
  const { toast } = useAdmin();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ amount: "", utr: "", paidOn: new Date().toISOString().slice(0, 10) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { data, error: loadError, isLoading, refetch } = useQuery({ queryKey: ["agent-wallet", page], queryFn: () => partnerApi<WalletData>(`/agent/wallet${qs({ page })}`) });
  if (loadError) return <ErrorState error={loadError} onRetry={() => refetch()} />;
  if (!data) return <Spinner />;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      client.setQueryData(["agent-wallet", 1], await partnerApi<WalletData>("/agent/wallet/top-ups", { method: "POST", body: { amount: Number(form.amount), utr: form.utr, paidOn: form.paidOn } }));
      setPage(1);
      setOpen(false);
      setForm({ amount: "", utr: "", paidOn: new Date().toISOString().slice(0, 10) });
      toast("Top-up submitted. We'll credit your wallet once the transfer is verified.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn't submit");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader title="Wallet" description="Pay for bookings instantly from your balance. Refunds and commissions are credited here." actions={approved && <Button onClick={() => setOpen(true)}><Plus /> Add money</Button>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
        <div className="min-w-0 space-y-6">
          <Card title="Balance"><p className="text-3xl font-bold tabular-nums">{money(data.balance)}</p></Card>
          <Card title="Top-up requests">
            {!data.topUps.length ? <p className="text-sm text-ink-muted">None yet.</p> : (
              <ul className="divide-y divide-line text-sm">
                {data.topUps.map((topUp) => (
                  <li key={topUp.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2"><span className="font-semibold tabular-nums">{money(topUp.amount)}</span><Badge>{topUp.status}</Badge></div>
                    <p className="text-xs text-ink-muted">UTR {topUp.utr} · paid {when(topUp.paidOn)}</p>
                    {topUp.note && <p className="text-xs text-danger">{topUp.note}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="min-w-0">
          <DataTable columns={columns} rows={data.items} loading={isLoading} rowKey={(row) => row.id} empty="No wallet activity yet." />
          <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
        </div>
      </div>
      <ActionDialog open={open} onOpenChange={setOpen} title="Add money by bank transfer" description="Transfer the amount to our bank account first, then enter the transfer reference (UTR). Finance verifies it and credits your wallet.">
        <form onSubmit={submit} className="space-y-4">
          <TextBox label="Amount (₹)" type="number" min={100} required value={form.amount} onChange={(amount) => setForm({ ...form, amount })} />
          <TextBox label="Transfer reference (UTR)" required value={form.utr} onChange={(utr) => setForm({ ...form, utr: utr.toUpperCase() })} />
          <TextBox label="Transfer date" type="date" required max={new Date().toISOString().slice(0, 10)} value={form.paidOn} onChange={(paidOn) => setForm({ ...form, paidOn })} />
          {data.bank ? (
            <dl className="grid grid-cols-2 gap-2 rounded-md bg-surface p-3 text-sm">
              <div><dt className="text-xs text-ink-muted">Account name</dt><dd className="font-semibold">{data.bank.accountName}</dd></div>
              <div><dt className="text-xs text-ink-muted">Bank</dt><dd className="font-semibold">{data.bank.bankName}</dd></div>
              <div><dt className="text-xs text-ink-muted">Account number</dt><dd className="font-semibold tabular-nums">{data.bank.accountNumber}</dd></div>
              <div><dt className="text-xs text-ink-muted">IFSC</dt><dd className="font-semibold">{data.bank.ifsc}</dd></div>
              {data.bank.instructions && <p className="col-span-2 text-xs text-ink-muted">{data.bank.instructions}</p>}
            </dl>
          ) : <p className="rounded-md bg-accent/20 px-3 py-2 text-sm text-accent-ink">Our bank details aren&apos;t published here yet. Contact support for them before transferring.</p>}
          {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Submit for verification</Button></div>
        </form>
      </ActionDialog>
    </>
  );
}

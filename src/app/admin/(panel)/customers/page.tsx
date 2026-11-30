"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { inputClass } from "@/components/admin/fields";
import { RequirePermission } from "@/components/admin/shell";
import { ActionDialog, Badge, DataTable, FilterSelect, PageHeader, Pagination, SearchBox, Toolbar, useAdmin, useListState, when, type Column } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { adminApi, qs, type Paged } from "@/lib/admin-api";

interface CustomerRow { id: string; name: string; email: string; mobile: string | null; status: string; emailVerified: boolean; mobileVerified: boolean; bookings: number; createdAt: string; lastLoginAt: string | null }

const columns: Column<CustomerRow>[] = [
  { key: "name", label: "Name", render: (row) => row.name || row.email },
  { key: "email", label: "Contact", render: (row) => <><span className="block">{row.email}{row.emailVerified && " ✓"}</span><span className="text-xs text-ink-muted">{row.mobile ?? "—"}{row.mobileVerified && " ✓"}</span></> },
  { key: "status", label: "Status", render: (row) => <Badge>{row.status}</Badge> },
  { key: "bookings", label: "Bookings", className: "text-right" },
  { key: "createdAt", label: "Joined", sortable: true, render: (row) => when(row.createdAt) },
  { key: "lastLoginAt", label: "Last sign-in", sortable: true, render: (row) => when(row.lastLoginAt, true) },
];

/** Adds a customer who booked by phone or in person; they can be emailed a link to set a password. */
function NewCustomer({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const { toast } = useAdmin();
  const [form, setForm] = useState({ name: "", email: "", mobile: "", invite: true });
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const created = await adminApi<{ id: string }>("/admin/customers", { method: "POST", body: form });
      toast(form.invite ? "Customer added and emailed a link to set a password" : "Customer added");
      router.push(`/admin/customers/${created.id}`);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't add the customer", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="New customer" description="For customers who book by phone or in person.">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium">Full name<input required minLength={2} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={cn(inputClass, "h-10")} /></label>
        <label className="block text-sm font-medium">Email<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className={cn(inputClass, "h-10")} /></label>
        <label className="block text-sm font-medium">Mobile<input required value={form.mobile} onChange={(event) => setForm({ ...form, mobile: event.target.value })} className={cn(inputClass, "h-10")} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.invite} onChange={(event) => setForm({ ...form, invite: event.target.checked })} className="size-4 accent-[var(--brand)]" /> Email them a link to set a password</label>
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Add customer</Button></div>
      </form>
    </ActionDialog>
  );
}

function Customers() {
  const { can } = useAdmin();
  const [creating, setCreating] = useState(false);
  const list = useListState();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-customers", list.params], queryFn: () => adminApi<Paged<CustomerRow>>(`/admin/customers${qs(list.params)}`) });
  return (
    <>
      <PageHeader title="Customers" description="Registered customer accounts. ✓ marks a verified email or mobile." actions={can("users.write") && <Button onClick={() => setCreating(true)}><Plus /> New customer</Button>} />
      <NewCustomer open={creating} onOpenChange={setCreating} />
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder="Name, email or mobile" />
        <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={["ACTIVE", "BLOCKED"]} />
      </Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} sort={list.sort} onSort={list.toggleSort} rowKey={(row) => row.id} rowHref={(row) => `/admin/customers/${row.id}`} empty="No customers match." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
    </>
  );
}

export default function CustomersPage() {
  return <RequirePermission permission="users.read"><Customers /></RequirePermission>;
}

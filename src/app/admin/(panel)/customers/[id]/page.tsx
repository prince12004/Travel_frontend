"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { profileSchema } from "@travel/validations";
import { Ban, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { use, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { RequirePermission } from "@/components/admin/shell";
import { Badge, Card, ErrorState, humanize, KeyValues, money, PageHeader, Spinner, Tabs, useAdmin, when } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/form-fields";
import { adminApi } from "@/lib/admin-api";

interface Customer {
  id: string; name: string; email: string; mobile: string | null; status: string; emailVerified: boolean; mobileVerified: boolean; createdAt: string; lastLoginAt: string | null; walletBalance: number; activeSessions: number;
  bookings: { reference: string; title: string; status: string; totalAmount: number; createdAt: string; category: string }[];
  payments: { id: string; provider: string; amount: number; status: string; createdAt: string; booking: { reference: string } }[];
  leads: { id: string; reference: string; type: string; status: string; createdAt: string }[];
  activity: { id: string; action: string; createdAt: string }[];
}

function EditForm({ customer, onSaved }: { customer: Customer; onSaved: (value: Customer) => void }) {
  const { toast } = useAdmin();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), values: { name: customer.name, email: customer.email, mobile: customer.mobile ?? "" } });
  const save = handleSubmit(async (values) => {
    try {
      onSaved(await adminApi<Customer>(`/admin/customers/${customer.id}`, { method: "PATCH", body: values }));
      toast("Customer updated");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't save", "error");
    }
  });
  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-3">
      <TextInput label="Name" error={errors.name?.message} {...register("name")} />
      <TextInput label="Email" type="email" error={errors.email?.message} {...register("email")} />
      <TextInput label="Mobile" error={errors.mobile?.message} {...register("mobile")} />
      <div className="sm:col-span-3"><Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="animate-spin" />}Save changes</Button></div>
    </form>
  );
}

function CustomerDetail({ id }: { id: string }) {
  const { can, toast } = useAdmin();
  const router = useRouter();
  const client = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-customer", id], queryFn: () => adminApi<Customer>(`/admin/customers/${id}`) });
  const [tab, setTab] = useState<"bookings" | "payments" | "leads" | "activity">("bookings");
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (isLoading || !data) return <Spinner />;
  const blocked = data.status === "BLOCKED";
  const setData = (value: Customer) => client.setQueryData(["admin-customer", id], value);
  const toggleBlock = async () => {
    try {
      setData(await adminApi<Customer>(`/admin/customers/${id}/block`, { method: blocked ? "DELETE" : "POST" }));
      toast(blocked ? "Customer unblocked" : "Customer blocked and signed out everywhere");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "That didn't work", "error");
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${data.email}? This can't be undone. Customers with bookings can't be deleted; block them instead.`)) return;
    try {
      await adminApi(`/admin/customers/${id}`, { method: "DELETE" });
      toast("Customer deleted");
      await client.invalidateQueries({ queryKey: ["admin-customers"] });
      router.push("/admin/customers");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "That didn't work", "error");
    }
  };

  return (
    <>
      <PageHeader title={data.name || data.email} description={<span className="flex items-center gap-2">{data.email} <Badge>{data.status}</Badge></span>} back={{ href: "/admin/customers", label: "Customers" }} actions={can("users.write") && <><Button variant="outline" onClick={toggleBlock}>{blocked ? <ShieldCheck /> : <Ban />}{blocked ? "Unblock" : "Block"}</Button><Button variant="outline" className="text-danger" onClick={remove}><Trash2 /> Delete</Button></>} />
      <div className="space-y-6">
        <Card title="Account">
          <KeyValues items={[["Joined", when(data.createdAt)], ["Last sign-in", when(data.lastLoginAt, true)], ["Email verified", data.emailVerified ? "Yes" : "No"], ["Mobile verified", data.mobileVerified ? "Yes" : "No"], ["Wallet balance", money(data.walletBalance)], ["Active sessions", data.activeSessions]]} />
        </Card>
        {can("users.write") && <Card title="Edit details"><EditForm customer={data} onSaved={setData} /></Card>}
        <div>
          <Tabs value={tab} onChange={setTab} tabs={[{ value: "bookings", label: "Bookings", count: data.bookings.length }, { value: "payments", label: "Payments", count: data.payments.length }, { value: "leads", label: "Enquiries", count: data.leads.length }, { value: "activity", label: "Activity", count: data.activity.length }]} />
          <Card>
            {tab === "bookings" && (data.bookings.length ? <ul className="divide-y divide-line text-sm">{data.bookings.map((row) => <li key={row.reference} className="flex items-center justify-between gap-3 py-2"><Link href={`/admin/bookings/${row.reference}`} className="hover:text-brand"><span className="font-semibold">{row.title}</span><span className="block text-xs text-ink-muted">{row.reference} · {humanize(row.category)} · {when(row.createdAt)}</span></Link><span className="flex items-center gap-3"><span className="tabular-nums">{money(row.totalAmount)}</span><Badge>{row.status}</Badge></span></li>)}</ul> : <p className="text-sm text-ink-muted">No bookings.</p>)}
            {tab === "payments" && (data.payments.length ? <ul className="divide-y divide-line text-sm">{data.payments.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2"><span>{row.booking.reference} · <span className="capitalize">{row.provider}</span> · {when(row.createdAt, true)}</span><span className="flex items-center gap-3"><span className="tabular-nums">{money(row.amount)}</span><Badge>{row.status}</Badge></span></li>)}</ul> : <p className="text-sm text-ink-muted">No payments.</p>)}
            {tab === "leads" && (data.leads.length ? <ul className="divide-y divide-line text-sm">{data.leads.map((row) => <li key={row.id} className="flex items-center justify-between gap-3 py-2"><Link href={`/admin/leads/${row.id}`} className="hover:text-brand">{row.reference} · {humanize(row.type)} · {when(row.createdAt)}</Link><Badge>{row.status}</Badge></li>)}</ul> : <p className="text-sm text-ink-muted">No enquiries.</p>)}
            {tab === "activity" && (data.activity.length ? <ul className="divide-y divide-line text-sm">{data.activity.map((row) => <li key={row.id} className="flex justify-between gap-3 py-2"><span>{humanize(row.action)}</span><span className="text-xs text-ink-muted">{when(row.createdAt, true)}</span></li>)}</ul> : <p className="text-sm text-ink-muted">No recorded activity.</p>)}
          </Card>
        </div>
      </div>
    </>
  );
}

export default function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <RequirePermission permission="users.read"><CustomerDetail id={id} /></RequirePermission>;
}

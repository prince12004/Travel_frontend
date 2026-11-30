"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { CustomerForm, type AgentCustomer } from "@/components/partner/customer-form";
import { ActionDialog, DataTable, PageHeader, Pagination, SearchBox, Toolbar, useAdmin, useListState, when, type Column } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { partnerApi, qs, type Paged } from "@/lib/partner-api";

export default function Customers() {
  const { toast } = useAdmin();
  const list = useListState();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["agent-customers", list.params], queryFn: () => partnerApi<Paged<AgentCustomer>>(`/agent/customers${qs(list.params)}`) });
  const [editing, setEditing] = useState<AgentCustomer | "new" | null>(null);
  const remove = async (customer: AgentCustomer) => {
    if (!window.confirm(`Delete ${customer.name}?`)) return;
    try {
      await partnerApi(`/agent/customers/${customer.id}`, { method: "DELETE" });
      await refetch();
      toast("Customer deleted");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't delete", "error");
    }
  };
  const columns: Column<AgentCustomer>[] = [
    { key: "name", label: "Name", render: (row) => <button type="button" onClick={() => setEditing(row)} className="font-semibold text-brand hover:underline">{row.name}</button> },
    { key: "mobile", label: "Contact", render: (row) => <><span className="block">{row.mobile}</span><span className="text-xs text-ink-muted">{row.email ?? "—"}</span></> },
    { key: "quotations", label: "Quotations", className: "text-right" },
    { key: "createdAt", label: "Added", render: (row) => when(row.createdAt) },
    { key: "actions", label: "", className: "text-right", render: (row) => row.quotations === 0 ? <Button size="sm" variant="ghost" onClick={() => remove(row)}>Delete</Button> : null },
  ];
  return (
    <>
      <PageHeader title="Customers" description="Your own customer list, used on quotations. Customers never see your cost or commission." actions={<Button onClick={() => setEditing("new")}><Plus /> Add customer</Button>} />
      <Toolbar><SearchBox value={list.input} onChange={list.setInput} placeholder="Name, mobile or email" /></Toolbar>
      <DataTable columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.id} empty="No customers yet." />
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
      <ActionDialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} title={editing === "new" ? "Add customer" : "Edit customer"}>
        {editing !== null && <CustomerForm customer={editing === "new" ? null : editing} onCancel={() => setEditing(null)} onSaved={async () => { setEditing(null); await refetch(); toast("Customer saved"); }} />}
      </ActionDialog>
    </>
  );
}

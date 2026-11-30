"use client";

import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { TextBox } from "@/components/admin/editors";
import { Button } from "@/components/ui/button";
import { partnerApi } from "@/lib/partner-api";

export interface AgentCustomer { id: string; name: string; mobile: string; email: string | null; quotations: number; createdAt: string }

export function CustomerForm({ customer, onSaved, onCancel }: { customer?: AgentCustomer | null; onSaved: (customer: AgentCustomer) => void; onCancel: () => void }) {
  const [form, setForm] = useState({ name: customer?.name ?? "", mobile: customer?.mobile ?? "", email: customer?.email ?? "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setBusy(true);
    setError("");
    try {
      onSaved(await partnerApi<AgentCustomer>(customer ? `/agent/customers/${customer.id}` : "/agent/customers", { method: customer ? "PATCH" : "POST", body: form }));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn't save");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <TextBox label="Full name" required value={form.name} onChange={(name) => setForm({ ...form, name })} />
      <TextBox label="Mobile" required value={form.mobile} onChange={(mobile) => setForm({ ...form, mobile: mobile.replace(/\D/g, "").slice(0, 10) })} />
      <TextBox label="Email (optional)" type="email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Save customer</Button></div>
    </form>
  );
}


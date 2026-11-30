"use client";

import { MessageSquare } from "lucide-react";
import Link from "next/link";
import { AccountHeading, Panel } from "@/components/account/account-shell";
import { useMyLeads } from "@/components/account/use-account";
import { EmptyState } from "@/components/site/empty-state";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

export default function EnquiriesPage() {
  const { data: leads = [], isLoading } = useMyLeads();
  return (
    <>
      <AccountHeading title="My Enquiries" description="Enquiries sent with your account email or mobile number." />
      {isLoading ? <Panel><div className="h-24 animate-pulse rounded-md bg-surface" /></Panel> : leads.length === 0 ? (
        <EmptyState icon={MessageSquare} title="No enquiries yet" action={<Button asChild><Link href="/contact-us">Send an enquiry</Link></Button>} />
      ) : (
        <ul className="space-y-3">
          {leads.map((lead) => (
            <li key={lead.id}>
              <Panel>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand">{lead.type.replace(/-/g, " ")}</p>
                    <p className="mt-1 font-bold">{lead.topic ?? "General enquiry"}</p>
                    <p className="text-xs text-ink-muted">Ref {lead.reference} · {formatDate(lead.createdAt, "d MMM yyyy, h:mm a")}</p>
                  </div>
                  <span className="rounded-sm bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand">{lead.status}</span>
                </div>
                {(lead.message || lead.details) && (
                  <dl className="mt-3 grid gap-x-6 gap-y-1 border-t border-line pt-3 text-sm sm:grid-cols-2">
                    {Object.entries(lead.details ?? {}).map(([key, value]) => <div key={key} className="flex gap-2"><dt className="capitalize text-ink-muted">{key.replace(/([A-Z])/g, " $1").toLowerCase()}:</dt><dd className="font-medium">{String(value)}</dd></div>)}
                    {lead.message && <div className="sm:col-span-2"><dt className="sr-only">Message</dt><dd className="text-ink-muted">{lead.message}</dd></div>}
                  </dl>
                )}
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

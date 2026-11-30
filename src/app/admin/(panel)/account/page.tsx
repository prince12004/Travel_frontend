"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Badge, Card, ErrorState, KeyValues, PageHeader, Spinner, useAdmin, when } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/admin-api";

interface Session { family: string; lastActive: string; expiresAt: string }

export default function AccountPage() {
  const { me, toast } = useAdmin();
  const [busy, setBusy] = useState("");
  const { data, error, refetch } = useQuery({ queryKey: ["admin-my-sessions"], queryFn: () => adminApi<Session[]>("/admin/me/sessions") });
  const revoke = async (family: string) => {
    setBusy(family);
    try {
      await adminApi(`/admin/me/sessions/${family}`, { method: "DELETE" });
      await refetch();
      toast("Signed out of that session");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't sign out", "error");
    } finally {
      setBusy("");
    }
  };
  return (
    <>
      <PageHeader title="My account" description="Your admin profile and where you're signed in." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Profile">
          <KeyValues items={[["Name", me.name], ["Email", me.email], ["Roles", <span key="roles" className="flex flex-wrap gap-1">{me.roles.map((role) => <Badge key={role.key} tone="info">{role.name}</Badge>)}</span>], ["Permissions", `${me.permissions.length} granted`]]} />
          <p className="mt-4 text-sm text-ink-muted">To change your password, use <Link href="/admin/forgot-password" className="font-semibold text-brand hover:underline">reset password</Link>. Resetting signs you out everywhere.</p>
        </Card>
        <Card title="Active sessions">
          {error ? <ErrorState error={error} onRetry={() => refetch()} /> : !data ? <Spinner /> : !data.length ? <p className="text-sm text-ink-muted">No other active sessions.</p> : (
            <ul className="divide-y divide-line">
              {data.map((session) => (
                <li key={session.family} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span>Signed in {when(session.lastActive, true)}<span className="block text-xs text-ink-muted">Expires {when(session.expiresAt)}</span></span>
                  <Button size="sm" variant="outline" disabled={busy === session.family} onClick={() => revoke(session.family)}>Sign out</Button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-ink-muted">Sessions include this browser and any customer-site sign-ins on the same account.</p>
        </Card>
      </div>
    </>
  );
}

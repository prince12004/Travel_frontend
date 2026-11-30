"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Loader2, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { TextBox } from "@/components/admin/editors";
import { RequirePermission } from "@/components/admin/shell";
import { ActionDialog, Badge, Card, DataTable, ErrorState, PageHeader, Spinner, Tabs, humanize, useAdmin, when, type Column } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/admin-api";

interface StaffRow { id: string; name: string; email: string; mobile: string | null; active: boolean; lastLoginAt: string | null; createdAt: string; roles: { id: string; key: string; name: string }[] }
interface Role { id: string; key: string; name: string; users: number; permissions: string[]; system: boolean }
interface RolesData { roles: Role[]; permissions: string[] }
interface Session { family: string; lastActive: string; expiresAt: string }

const errorText = (failure: unknown) => (failure instanceof Error ? failure.message : "Something went wrong");

function useRoles() {
  return useQuery({ queryKey: ["admin-roles"], queryFn: () => adminApi<RolesData>("/admin/roles") });
}

function RolePicker({ roles, value, onChange }: { roles: Role[]; value: string[]; onChange: (value: string[]) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">Roles</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {roles.map((role) => (
          <label key={role.id} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm">
            <input type="checkbox" checked={value.includes(role.id)} onChange={(event) => onChange(event.target.checked ? [...value, role.id] : value.filter((id) => id !== role.id))} className="size-4 accent-[var(--brand)]" />
            {role.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function OneTimePassword({ password, onDone }: { password: string; onDone: () => void }) {
  const { toast } = useAdmin();
  return (
    <div>
      <p className="text-sm">Share this temporary password securely. It won&apos;t be shown again; they should change it after signing in.</p>
      <div className="mt-3 flex items-center gap-2 rounded-md bg-surface px-3 py-2">
        <code className="flex-1 break-all font-mono text-base font-semibold">{password}</code>
        <Button type="button" size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(password).then(() => toast("Password copied"), () => toast("Couldn't copy", "error"))}><Copy /> Copy</Button>
      </div>
      <div className="mt-5 flex justify-end"><Button onClick={onDone}>Done</Button></div>
    </div>
  );
}

function CreateStaff({ roles, onClose }: { roles: Role[]; onClose: () => void }) {
  const client = useQueryClient();
  const [form, setForm] = useState({ name: "", email: "", mobile: "", roleIds: [] as string[] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.roleIds.length) return setError("Choose at least one role.");
    setBusy(true);
    setError("");
    try {
      const result = await adminApi<{ temporaryPassword: string }>("/admin/staff", { method: "POST", body: { ...form, mobile: form.mobile || undefined } });
      setPassword(result.temporaryPassword);
      client.invalidateQueries({ queryKey: ["admin-staff"] });
      client.invalidateQueries({ queryKey: ["admin-roles"] });
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  };
  if (password) return <OneTimePassword password={password} onDone={onClose} />;
  return (
    <form onSubmit={submit} className="space-y-4">
      <TextBox label="Full name" required value={form.name} onChange={(name) => setForm({ ...form, name })} />
      <TextBox label="Work email" type="email" required value={form.email} onChange={(email) => setForm({ ...form, email })} />
      <TextBox label="Mobile (optional)" value={form.mobile} onChange={(mobile) => setForm({ ...form, mobile })} />
      <RolePicker roles={roles} value={form.roleIds} onChange={(roleIds) => setForm({ ...form, roleIds })} />
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Create account</Button></div>
    </form>
  );
}

function EditStaff({ member, roles, onClose }: { member: StaffRow; roles: Role[]; onClose: () => void }) {
  const { me, toast } = useAdmin();
  const client = useQueryClient();
  const [form, setForm] = useState({ name: member.name, roleIds: member.roles.map((role) => role.id), active: member.active });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const sessions = useQuery({ queryKey: ["admin-staff-sessions", member.id], queryFn: () => adminApi<Session[]>(`/admin/staff/${member.id}/sessions`) });
  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try { await task(); } catch (failure) { setError(errorText(failure)); } finally { setBusy(false); }
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!form.roleIds.length) return setError("Choose at least one role.");
    run(async () => {
      client.setQueryData(["admin-staff"], await adminApi<StaffRow[]>(`/admin/staff/${member.id}`, { method: "PUT", body: form }));
      client.invalidateQueries({ queryKey: ["admin-roles"] });
      toast("Staff member updated");
      onClose();
    });
  };
  if (password) return <OneTimePassword password={password} onDone={onClose} />;
  return (
    <form onSubmit={save} className="space-y-4">
      <p className="text-sm text-ink-muted">{member.email}</p>
      <TextBox label="Full name" required value={form.name} onChange={(name) => setForm({ ...form, name })} />
      <RolePicker roles={roles} value={form.roleIds} onChange={(roleIds) => setForm({ ...form, roleIds })} />
      <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.active} disabled={member.id === me.id} onChange={(event) => setForm({ ...form, active: event.target.checked })} className="size-4 accent-[var(--brand)]" /> Account active {member.id === me.id && <span className="font-normal text-ink-muted">(you can&apos;t deactivate yourself)</span>}</label>
      <div className="rounded-md border border-line p-3">
        <p className="text-sm font-semibold">Signed-in devices</p>
        {sessions.isLoading ? <p className="mt-1 text-sm text-ink-muted">Loading…</p> : !sessions.data?.length ? <p className="mt-1 text-sm text-ink-muted">No active sessions.</p> : (
          <ul className="mt-2 space-y-1.5">{sessions.data.map((session) => (
            <li key={session.family} className="flex items-center justify-between gap-2 text-sm"><span>Active {when(session.lastActive, true)}</span><Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => run(async () => { await adminApi(`/admin/staff/${member.id}/sessions/${session.family}`, { method: "DELETE" }); await sessions.refetch(); toast("Session signed out"); })}>Sign out</Button></li>
          ))}</ul>
        )}
      </div>
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={() => { if (window.confirm(`Reset ${member.name}'s password? They'll be signed out everywhere.`)) run(async () => { setPassword((await adminApi<{ temporaryPassword: string }>(`/admin/staff/${member.id}/reset-password`, { method: "POST" })).temporaryPassword); }); }}>Reset password</Button>
        <div className="flex gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Save</Button></div>
      </div>
    </form>
  );
}

function StaffTab({ roles }: { roles: Role[] }) {
  const { can } = useAdmin();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-staff"], queryFn: () => adminApi<StaffRow[]>("/admin/staff") });
  const [dialog, setDialog] = useState<StaffRow | "new" | null>(null);
  const columns: Column<StaffRow>[] = [
    { key: "name", label: "Name", render: (row) => <><span className="block font-semibold">{row.name}</span><span className="text-xs text-ink-muted">{row.email}</span></> },
    { key: "roles", label: "Roles", render: (row) => <div className="flex flex-wrap gap-1">{row.roles.map((role) => <Badge key={role.id} tone="info">{role.name}</Badge>)}</div> },
    { key: "active", label: "Status", render: (row) => <Badge>{row.active ? "ACTIVE" : "BLOCKED"}</Badge> },
    { key: "lastLoginAt", label: "Last sign-in", render: (row) => when(row.lastLoginAt, true) },
    ...(can("staff.write") ? [{ key: "edit", label: "", className: "text-right", render: (row: StaffRow) => <Button size="sm" variant="outline" onClick={() => setDialog(row)}>Edit</Button> }] : []),
  ];
  return (
    <>
      {can("staff.write") && <div className="mb-4 flex justify-end"><Button onClick={() => setDialog("new")}><Plus /> Add staff member</Button></div>}
      <DataTable columns={columns} rows={data} loading={isLoading} error={error} onRetry={refetch} rowKey={(row) => row.id} empty="No staff accounts yet." />
      <ActionDialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)} title={dialog === "new" ? "Add staff member" : "Edit staff member"} description={dialog === "new" ? "They'll get a temporary password to sign in to the admin panel." : undefined}>
        {dialog === "new" ? <CreateStaff roles={roles} onClose={() => setDialog(null)} /> : dialog && <EditStaff key={dialog.id} member={dialog} roles={roles} onClose={() => setDialog(null)} />}
      </ActionDialog>
    </>
  );
}

function PermissionMatrix({ permissions, value, onChange, disabled }: { permissions: string[]; value: string[]; onChange: (value: string[]) => void; disabled?: boolean }) {
  const modules = [...new Set(permissions.map((key) => key.split(".")[0]))];
  return (
    <div className="max-h-[50vh] overflow-y-auto rounded-md border border-line">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-canvas text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-3 py-2 text-left">Module</th><th className="px-3 py-2 text-left">Allowed actions</th></tr></thead>
        <tbody className="divide-y divide-line">
          {modules.map((module) => (
            <tr key={module}>
              <td className="px-3 py-2 font-semibold">{humanize(module)}</td>
              <td className="px-3 py-2"><div className="flex flex-wrap gap-x-4 gap-y-1">{permissions.filter((key) => key.startsWith(`${module}.`)).map((key) => (
                <label key={key} className="flex items-center gap-1.5"><input type="checkbox" disabled={disabled} checked={value.includes(key)} onChange={(event) => onChange(event.target.checked ? [...value, key] : value.filter((item) => item !== key))} className="size-4 accent-[var(--brand)]" />{humanize(key.split(".")[1])}</label>
              ))}</div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RoleEditor({ role, permissions, onClose }: { role: Role | null; permissions: string[]; onClose: () => void }) {
  const { toast } = useAdmin();
  const client = useQueryClient();
  const [form, setForm] = useState({ name: role?.name ?? "", key: role?.key ?? "", permissions: role?.permissions ?? [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = role ? { name: form.name, permissions: form.permissions } : form;
      client.setQueryData(["admin-roles"], await adminApi<RolesData>(role ? `/admin/roles/${role.id}` : "/admin/roles", { method: role ? "PUT" : "POST", body }));
      toast(role ? "Role updated" : "Role created");
      onClose();
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextBox label="Role name" required value={form.name} onChange={(name) => setForm({ ...form, name })} />
        {!role && <TextBox label="Key" required value={form.key} placeholder="e.g. visa_desk" onChange={(key) => setForm({ ...form, key: key.toLowerCase().replace(/[^a-z0-9_]/g, "_") })} />}
      </div>
      <PermissionMatrix permissions={permissions} value={form.permissions} onChange={(value) => setForm({ ...form, permissions: value })} />
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}{role ? "Save role" : "Create role"}</Button></div>
    </form>
  );
}

function RolesTab({ data }: { data: RolesData }) {
  const { can, toast } = useAdmin();
  const client = useQueryClient();
  const [editing, setEditing] = useState<Role | "new" | null>(null);
  const remove = async (role: Role) => {
    if (!window.confirm(`Delete the ${role.name} role?`)) return;
    try {
      client.setQueryData(["admin-roles"], await adminApi<RolesData>(`/admin/roles/${role.id}`, { method: "DELETE" }));
      toast("Role deleted");
    } catch (failure) {
      toast(errorText(failure), "error");
    }
  };
  return (
    <>
      {can("staff.write") && <div className="mb-4 flex justify-end"><Button onClick={() => setEditing("new")}><Plus /> New role</Button></div>}
      <div className="grid gap-4 lg:grid-cols-2">
        {data.roles.map((role) => (
          <Card key={role.id} title={role.name} actions={<span className="text-xs text-ink-muted">{role.users} {role.users === 1 ? "person" : "people"}</span>}>
            <p className="text-sm text-ink-muted">{role.system ? "Every permission, always. This role can't be changed." : role.permissions.length ? role.permissions.map((key) => humanize(key)).join(" · ") : "No permissions yet."}</p>
            {can("staff.write") && !role.system && (
              <div className="mt-4 flex gap-2"><Button size="sm" variant="outline" onClick={() => setEditing(role)}>Edit permissions</Button>{role.users === 0 && <Button size="sm" variant="outline" onClick={() => remove(role)}>Delete</Button>}</div>
            )}
          </Card>
        ))}
      </div>
      <ActionDialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} title={editing === "new" ? "New role" : editing ? `Edit ${editing.name}` : ""} description="Tick what this role may see (read) and change (write) in each module.">
        {editing && <RoleEditor key={editing === "new" ? "new" : editing.id} role={editing === "new" ? null : editing} permissions={data.permissions} onClose={() => setEditing(null)} />}
      </ActionDialog>
    </>
  );
}

function Staff() {
  const roles = useRoles();
  const [tab, setTab] = useState<"staff" | "roles">("staff");
  if (roles.error) return <ErrorState error={roles.error} onRetry={() => roles.refetch()} />;
  if (!roles.data) return <Spinner />;
  return (
    <>
      <PageHeader title="Staff & roles" description="Who can sign in to the admin panel, and what each role is allowed to do." />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: "staff", label: "Staff" }, { value: "roles", label: "Roles & permissions", count: roles.data.roles.length }]} />
      {tab === "staff" ? <StaffTab roles={roles.data.roles} /> : <RolesTab data={roles.data} />}
    </>
  );
}

export default function StaffPage() {
  return <RequirePermission permission="staff.read"><Staff /></RequirePermission>;
}

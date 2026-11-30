"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Repeater, TextBox } from "@/components/admin/editors";
import { RequirePermission } from "@/components/admin/shell";
import { Card, ErrorState, PageHeader, Spinner, useAdmin } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/admin-api";

interface Link { label: string; href: string }
interface HeaderItem extends Link { secondary: boolean; highlight: boolean; children: Link[] }
interface Navigation { header: HeaderItem[]; footer: { title: string; links: Link[] }[] }

function NavigationEditor() {
  const { can, toast } = useAdmin();
  const client = useQueryClient();
  const { data, error, refetch } = useQuery({ queryKey: ["admin-navigation"], queryFn: () => adminApi<Navigation>("/admin/navigation") });
  const [nav, setNav] = useState<Navigation | null>(null);
  const [busy, setBusy] = useState<"" | "header" | "footer">("");
  useEffect(() => { if (data && !nav) setNav(data); }, [data, nav]);
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!nav) return <Spinner />;
  const writable = can("cms.write");
  const save = async (part: "header" | "footer") => {
    setBusy(part);
    try {
      const saved = await adminApi<Navigation>(`/admin/navigation/${part}`, { method: "PUT", body: part === "header" ? { items: nav.header } : { columns: nav.footer } });
      setNav(saved);
      client.setQueryData(["admin-navigation"], saved);
      toast(`${part === "header" ? "Header menu" : "Footer"} saved. The website will update shortly.`);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't save", "error");
    } finally {
      setBusy("");
    }
  };
  return (
    <>
      <PageHeader title="Header & footer" description="Menu links shown on every page. Company details in the footer are edited under Settings." />
      <fieldset disabled={!writable} className="space-y-6">
        <Card title="Header menu" actions={writable && <Button size="sm" onClick={() => save("header")} disabled={!!busy}>{busy === "header" && <Loader2 className="animate-spin" />}Save header</Button>}>
          <Repeater items={nav.header} onChange={(header) => setNav({ ...nav, header })} addLabel="Add menu item" blank={() => ({ label: "", href: "/", secondary: false, highlight: false, children: [] })} render={(item, update) => (
            <div className="space-y-3 pr-8">
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
                <TextBox label="Label" required value={item.label} onChange={(label) => update({ label })} />
                <TextBox label="Link" required value={item.href} onChange={(href) => update({ href })} />
                <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={item.secondary} onChange={(event) => update({ secondary: event.target.checked })} className="size-4 accent-[var(--brand)]" /> Under “More” on laptops</label>
                <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={item.highlight} onChange={(event) => update({ highlight: event.target.checked })} className="size-4 accent-[var(--brand)]" /> Highlight</label>
              </div>
              <Repeater items={item.children} onChange={(children) => update({ children })} addLabel="Add dropdown link" blank={() => ({ label: "", href: "/" })} render={(child, change) => <div className="grid gap-3 pr-8 sm:grid-cols-2"><TextBox label="Label" required value={child.label} onChange={(label) => change({ label })} /><TextBox label="Link" required value={child.href} onChange={(href) => change({ href })} /></div>} />
            </div>
          )} />
        </Card>
        <Card title="Footer columns" actions={writable && <Button size="sm" onClick={() => save("footer")} disabled={!!busy}>{busy === "footer" && <Loader2 className="animate-spin" />}Save footer</Button>}>
          <Repeater items={nav.footer} onChange={(footer) => setNav({ ...nav, footer })} addLabel="Add column" blank={() => ({ title: "", links: [] })} render={(column, update) => (
            <div className="space-y-3 pr-8">
              <TextBox label="Column title" required value={column.title} onChange={(title) => update({ title })} />
              <Repeater items={column.links} onChange={(links) => update({ links })} addLabel="Add link" blank={() => ({ label: "", href: "/" })} render={(link, change) => <div className="grid gap-3 pr-8 sm:grid-cols-2"><TextBox label="Label" required value={link.label} onChange={(label) => change({ label })} /><TextBox label="Link" required value={link.href} onChange={(href) => change({ href })} /></div>} />
            </div>
          )} />
        </Card>
      </fieldset>
    </>
  );
}

export default function NavigationPage() {
  return <RequirePermission permission="cms.read"><NavigationEditor /></RequirePermission>;
}

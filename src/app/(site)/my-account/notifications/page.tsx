"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";
import { AccountHeading, Panel } from "@/components/account/account-shell";
import { EmptyState } from "@/components/site/empty-state";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export default function NotificationsPage() {
  const email = useSession((state) => state.session?.user.email);
  const client = useQueryClient();
  const { data: items = [] } = useQuery({ queryKey: ["notifications", email], queryFn: () => api.notifications.list(), enabled: !!email });
  const markAll = async () => { await api.notifications.markAllRead(); await client.invalidateQueries({ queryKey: ["notifications"] }); };
  return (
    <>
      <AccountHeading title="Notifications" action={items.some((item) => !item.read) ? <Button variant="outline" size="sm" onClick={markAll}>Mark all as read</Button> : undefined} />
      {items.length === 0 ? <EmptyState icon={Bell} title="You're all caught up" /> : (
        <Panel className="p-0 md:p-0">
          <ul className="divide-y divide-line">
            {items.map((item) => {
              const body = <><p className={cn("text-sm", !item.read && "font-bold")}>{item.title}</p><p className="text-sm text-ink-muted">{item.body}</p><p className="mt-1 text-xs text-ink-muted">{formatDate(item.createdAt, "d MMM yyyy, h:mm a")}</p></>;
              return (
                <li key={item.id} className={cn("flex gap-3 px-5 py-4", !item.read && "bg-brand-soft/50")}>
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", item.read ? "bg-transparent" : "bg-accent")} aria-hidden />
                  {item.href ? <Link href={item.href} className="min-w-0 flex-1 hover:text-brand">{body}</Link> : <div className="min-w-0 flex-1">{body}</div>}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
    </>
  );
}

"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, Bell, BookOpen, Building2, CalendarCheck, Car, Compass, FileText, Gauge, Globe2, Home, Image as ImageIcon, KeyRound, LogOut, Mail, Map, Menu, MessageSquare, MessagesSquare, Navigation, Palmtree, Settings, ShieldCheck, Store, Tag, Users, Wallet, X, type LucideIcon, FolderTree, TicketPercent, Star, LifeBuoy } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Dialog, DialogTitle, SheetContent } from "@/components/ui/dialog";
import { useHydrated } from "@/lib/hooks";
import { adminApi, adminLogout, useAdminSession } from "@/lib/admin-api";
import { cn } from "@/lib/utils";
import { AdminContext, ErrorState, Spinner, useAdmin, useToasts, when, type AdminMe } from "./ui";

interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
  permission: string;
}

const NAV: { group: string; links: NavLink[] }[] = [
  { group: "", links: [{ href: "/admin", label: "Dashboard", icon: Gauge, permission: "dashboard.read" }] },
  { group: "Operations", links: [
    { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck, permission: "bookings.read" },
    { href: "/admin/leads", label: "Enquiries & CRM", icon: MessageSquare, permission: "leads.read" },
    { href: "/admin/support", label: "Support tickets", icon: LifeBuoy, permission: "support.read" },
    { href: "/admin/chat", label: "Live chat", icon: MessagesSquare, permission: "leads.read" },
    { href: "/admin/customers", label: "Customers", icon: Users, permission: "users.read" },
  ] },
  { group: "Partners", links: [
    { href: "/admin/agents", label: "Agents", icon: Store, permission: "agents.read" },
    { href: "/admin/vendors", label: "Vendors", icon: Building2, permission: "vendors.read" },
    { href: "/admin/content/vendor-types", label: "Vendor types", icon: Tag, permission: "vendors.read" },
  ] },
  { group: "Inventory", links: [
    { href: "/admin/packages", label: "Holiday packages", icon: Palmtree, permission: "catalog.read" },
    { href: "/admin/properties", label: "Hotels, villas & resorts", icon: Building2, permission: "catalog.read" },
    { href: "/admin/content/categories", label: "Categories", icon: FolderTree, permission: "catalog.read" },
    { href: "/admin/reviews", label: "Reviews", icon: Star, permission: "catalog.read" },
    { href: "/admin/content/destinations", label: "Destinations", icon: Compass, permission: "catalog.read" },
    { href: "/admin/content/vehicles", label: "Vehicles", icon: Car, permission: "catalog.read" },
    { href: "/admin/content/add-on-services", label: "Add-on services", icon: Tag, permission: "catalog.read" },
    { href: "/admin/content/amenities", label: "Amenities", icon: Tag, permission: "catalog.read" },
    { href: "/admin/content/vehicle-categories", label: "Vehicle categories", icon: Car, permission: "catalog.read" },
    { href: "/admin/content/countries", label: "Countries, states & cities", icon: Globe2, permission: "catalog.read" },
  ] },
  { group: "Website", links: [
    { href: "/admin/homepage", label: "Homepage", icon: Home, permission: "cms.read" },
    { href: "/admin/content/banners", label: "Banners", icon: ImageIcon, permission: "cms.read" },
    { href: "/admin/navigation", label: "Header & footer", icon: Navigation, permission: "cms.read" },
    { href: "/admin/content/pages", label: "Pages", icon: FileText, permission: "cms.read" },
    { href: "/admin/content/offers", label: "Offers", icon: Tag, permission: "cms.read" },
    { href: "/admin/content/blogs", label: "Blog", icon: BookOpen, permission: "cms.read" },
    { href: "/admin/content/testimonials", label: "Testimonials", icon: MessageSquare, permission: "cms.read" },
    { href: "/admin/content/faqs", label: "FAQs", icon: FileText, permission: "cms.read" },
    { href: "/admin/media", label: "Media library", icon: ImageIcon, permission: "cms.read" },
  ] },
  { group: "Finance", links: [
    { href: "/admin/finance", label: "Payments & ledger", icon: Wallet, permission: "payments.read" },
    { href: "/admin/content/commission-rules", label: "Commission rules", icon: Tag, permission: "payments.read" },
    { href: "/admin/content/coupons", label: "Coupons", icon: TicketPercent, permission: "payments.read" },
    { href: "/admin/reports", label: "Reports", icon: BarChart3, permission: "reports.read" },
  ] },
  { group: "System", links: [
    { href: "/admin/staff", label: "Staff & roles", icon: ShieldCheck, permission: "staff.read" },
    { href: "/admin/notifications", label: "Messages", icon: Mail, permission: "notifications.read" },
    { href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings.read" },
    { href: "/admin/audit", label: "Audit log", icon: Map, permission: "audit.read" },
  ] },
];

function useMe() {
  const session = useAdminSession((state) => state.session);
  return useQuery({ queryKey: ["admin-me", session?.user.id], queryFn: () => adminApi<AdminMe>("/admin/me"), enabled: !!session, retry: false });
}

function NotificationBell() {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data } = useQuery({ queryKey: ["admin-notifications"], queryFn: () => adminApi<{ items: { id: string; title: string; body: string; href: string | null; createdAt: string; readAt: string | null }[]; unread: number }>("/admin/me/notifications"), refetchInterval: 60_000 });
  const markRead = async () => {
    await adminApi("/admin/me/notifications/read-all", { method: "POST" });
    await client.invalidateQueries({ queryKey: ["admin-notifications"] });
  };
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={`Notifications${data?.unread ? `, ${data.unread} unread` : ""}`} className="relative grid size-10 place-items-center rounded-md hover:bg-surface">
        <Bell className="size-5" />
        {!!data?.unread && <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-ink">{data.unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-24px))] rounded-lg bg-canvas shadow-panel">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-bold">Notifications</p>
            {!!data?.unread && <button type="button" onClick={markRead} className="text-xs font-semibold text-brand hover:underline">Mark all read</button>}
          </div>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {!data?.items.length && <li className="px-4 py-8 text-center text-sm text-ink-muted">You&apos;re all caught up.</li>}
            {data?.items.map((item) => (
              <li key={item.id} className={cn("px-4 py-3 text-sm", !item.readAt && "bg-brand-soft/50")}>
                {item.href ? <Link href={item.href} onClick={() => setOpen(false)} className="block hover:text-brand"><p className="font-semibold">{item.title}</p><p className="text-ink-muted">{item.body}</p></Link> : <><p className="font-semibold">{item.title}</p><p className="text-ink-muted">{item.body}</p></>}
                <p className="mt-1 text-xs text-ink-muted">{when(item.createdAt, true)}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Sidebar({ links, pathname, onNavigate }: { links: typeof NAV; pathname: string; onNavigate?: () => void }) {
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));
  return (
    <nav aria-label="Admin" className="space-y-5 px-3 py-4">
      {links.map((group) => (
        <div key={group.group || "main"}>
          {group.group && <p className="mb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-on-dark-muted">{group.group}</p>}
          <ul className="space-y-0.5">
            {group.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={onNavigate} aria-current={active(link.href) ? "page" : undefined} className={cn("flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors", active(link.href) ? "bg-accent text-accent-ink" : "text-on-dark hover:bg-white/10")}>
                  <link.icon className="size-4 shrink-0" aria-hidden />{link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const session = useAdminSession((state) => state.session);
  const me = useMe();
  const { toast, view } = useToasts();
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (hydrated && !session) router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
  }, [hydrated, session, pathname, router]);

  const value = useMemo(() => (me.data ? { me: me.data, can: (...permissions: string[]) => permissions.every((permission) => me.data!.permissions.includes(permission)), toast } : null), [me.data, toast]);
  const links = useMemo(() => NAV.map((group) => ({ ...group, links: group.links.filter((link) => me.data?.permissions.includes(link.permission)) })).filter((group) => group.links.length), [me.data]);

  if (!hydrated || !session || me.isLoading) return <Spinner label="Opening admin" />;
  if (me.error || !value) {
    return (
      <div className="mx-auto max-w-md p-8">
        <ErrorState error={me.error} onRetry={() => me.refetch()} />
        <button type="button" onClick={async () => { await adminLogout(); router.replace("/admin/login"); }} className="mt-4 w-full text-sm font-semibold text-brand hover:underline">Sign in with another account</button>
      </div>
    );
  }

  const signOut = async () => {
    await adminLogout();
    router.replace("/admin/login");
  };

  return (
    <AdminContext.Provider value={value}>
      <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[256px_1fr] print:block print:bg-canvas">
        <aside className="sticky top-0 hidden h-dvh overflow-y-auto bg-brand-deep lg:block print:hidden">
          <Link href="/admin" className="flex items-center gap-2 px-6 py-5 text-on-dark"><span className="grid size-8 place-items-center rounded-md bg-accent text-accent-ink"><Compass className="size-4" /></span><span className="font-display text-lg font-semibold">Admin</span></Link>
          <Sidebar links={links} pathname={pathname} />
        </aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-line bg-canvas px-4 md:px-6 print:hidden">
            <button type="button" onClick={() => setMenu(true)} aria-label="Open menu" className="grid size-10 place-items-center rounded-md hover:bg-surface lg:hidden"><Menu className="size-5" /></button>
            <Link href="/" target="_blank" className="hidden text-sm font-semibold text-brand hover:underline sm:block">View website ↗</Link>
            <div className="ml-auto flex items-center gap-1">
              <NotificationBell />
              <Link href="/admin/account" className="hidden items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface sm:flex"><KeyRound className="size-4 text-brand" /><span className="max-w-40 truncate font-semibold">{value.me.name}</span></Link>
              <button type="button" onClick={signOut} aria-label="Sign out" className="grid size-10 place-items-center rounded-md text-ink-muted hover:bg-surface hover:text-danger"><LogOut className="size-5" /></button>
            </div>
          </header>
          <main className="mx-auto max-w-[1400px] p-4 md:p-6 print:p-0">{children}</main>
        </div>
      </div>
      <Dialog open={menu} onOpenChange={setMenu}>
        <SheetContent aria-describedby={undefined} className="left-0 right-auto bg-brand-deep">
          <div className="flex items-center justify-between px-4 py-4 text-on-dark"><DialogTitle className="font-display text-lg font-semibold">Admin</DialogTitle><DialogPrimitive.Close aria-label="Close menu" className="grid size-10 place-items-center rounded-md hover:bg-white/10"><X className="size-5" /></DialogPrimitive.Close></div>
          <div className="overflow-y-auto"><Sidebar links={links} pathname={pathname} onNavigate={() => setMenu(false)} /></div>
        </SheetContent>
      </Dialog>
      {view}
    </AdminContext.Provider>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: false, retry: (count, error) => count < 1 && !(error instanceof Error && /permission|not found/i.test(error.message)) } } }));
  return <QueryClientProvider client={client}><Shell>{children}</Shell></QueryClientProvider>;
}

/** Shown on pages the signed-in staff member isn't allowed to use. The API enforces the same rule. */
export function RequirePermission({ permission, children }: { permission: string; children: ReactNode }) {
  const { can } = useAdmin();
  if (!can(permission)) {
    return (
      <div className="rounded-lg bg-canvas p-10 text-center shadow-card">
        <ShieldCheck className="mx-auto size-8 text-ink-muted" aria-hidden />
        <p className="mt-3 font-semibold">You don&apos;t have access to this section.</p>
        <p className="mt-1 text-sm text-ink-muted">Ask a Super Admin to update your role.</p>
      </div>
    );
  }
  return <>{children}</>;
}

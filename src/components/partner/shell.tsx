"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BookOpen, Building2, Car, CalendarCheck, Compass, FileText, Gauge, IdCard, IndianRupee, LogOut, Menu, Store, Users, Wallet, X, type LucideIcon, Star, LifeBuoy } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AdminContext, ErrorState, Spinner, useToasts, when } from "@/components/admin/ui";
import { Dialog, DialogTitle, SheetContent } from "@/components/ui/dialog";
import { useHydrated } from "@/lib/hooks";
import { partnerApi, partnerLogout, usePartnerSession } from "@/lib/partner-api";
import { cn } from "@/lib/utils";

export type PartnerKind = "agent" | "vendor";
export type KycStatus = "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "RESUBMISSION_REQUIRED";

export interface PartnerMe {
  kind: PartnerKind;
  user: { id: string; name: string; email: string; mobile: string | null };
  profile: {
    businessName: string; ownerName?: string; address: string; pan: string | null; gstin: string | null; kycStatus: KycStatus; suspended: boolean;
    defaultMarginPc?: number; logoUrl?: string | null; vendorType?: string; bankAccountName?: string | null; bankAccountNumber?: string | null; bankIfsc?: string | null;
  };
  wallet: { balance: number } | null;
  kyc: {
    status: KycStatus;
    editable: boolean;
    documents: { type: string; label: string; required: boolean }[];
    submission: { id: string; status: string; submittedAt: string | null; documents: { id: string; docType: string; mimeType: string; sizeBytes: number; uploadedAt: string }[] } | null;
    review: { status: string; reviewNote: string | null; reviewedAt: string | null } | null;
  };
}

const PartnerContext = createContext<{ me: PartnerMe; approved: boolean } | null>(null);

export function usePartner() {
  const value = useContext(PartnerContext);
  if (!value) throw new Error("usePartner must be used inside the partner shell");
  return value;
}

const NAV: Record<PartnerKind, { href: string; label: string; icon: LucideIcon }[]> = {
  agent: [
    { href: "/agent", label: "Dashboard", icon: Gauge },
    { href: "/agent/marketplace", label: "Marketplace", icon: Store },
    { href: "/agent/quotations", label: "Quotations", icon: FileText },
    { href: "/agent/customers", label: "Customers", icon: Users },
    { href: "/agent/bookings", label: "Bookings", icon: CalendarCheck },
    { href: "/agent/wallet", label: "Wallet", icon: Wallet },
    { href: "/agent/commissions", label: "Commissions", icon: IndianRupee },
    { href: "/agent/kyc", label: "KYC & profile", icon: IdCard },
    { href: "/agent/support", label: "Support", icon: LifeBuoy },
  ],
  vendor: [
    { href: "/vendor", label: "Dashboard", icon: Gauge },
    { href: "/vendor/listings", label: "My listings", icon: Building2 },
    { href: "/vendor/vehicles", label: "My vehicles", icon: Car },
    { href: "/vendor/reservations", label: "Reservations", icon: BookOpen },
    { href: "/vendor/reviews", label: "Reviews", icon: Star },
    { href: "/vendor/earnings", label: "Earnings & payouts", icon: IndianRupee },
    { href: "/vendor/kyc", label: "KYC & profile", icon: IdCard },
    { href: "/vendor/support", label: "Support", icon: LifeBuoy },
  ],
};

/** What an approved partner may do. Unapproved partners can only read, and complete KYC. */
const PERMISSIONS: Record<PartnerKind, string[]> = { agent: ["agent.write"], vendor: ["catalog.write"] };

function NotificationBell() {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data } = useQuery({ queryKey: ["partner-notifications"], queryFn: () => partnerApi<{ id: string; title: string; body: string; href?: string; createdAt: string; read: boolean }[]>("/me/notifications"), refetchInterval: 60_000 });
  const unread = data?.filter((item) => !item.read).length ?? 0;
  const markRead = async () => {
    await partnerApi("/me/notifications/read-all", { method: "POST" });
    await client.invalidateQueries({ queryKey: ["partner-notifications"] });
  };
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className="relative grid size-10 place-items-center rounded-md hover:bg-surface">
        <Bell className="size-5" />
        {!!unread && <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-ink">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-24px))] rounded-lg bg-canvas shadow-panel">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-bold">Notifications</p>
            {!!unread && <button type="button" onClick={markRead} className="text-xs font-semibold text-brand hover:underline">Mark all read</button>}
          </div>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {!data?.length && <li className="px-4 py-8 text-center text-sm text-ink-muted">You&apos;re all caught up.</li>}
            {data?.map((item) => (
              <li key={item.id} className={cn("px-4 py-3 text-sm", !item.read && "bg-brand-soft/50")}>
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

function Sidebar({ kind, pathname, onNavigate }: { kind: PartnerKind; pathname: string; onNavigate?: () => void }) {
  const active = (href: string) => (href === `/${kind}` ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  return (
    <nav aria-label={kind === "agent" ? "Agent portal" : "Vendor portal"} className="px-3 py-4">
      <ul className="space-y-0.5">
        {NAV[kind].map((link) => (
          <li key={link.href}>
            <Link href={link.href} onClick={onNavigate} aria-current={active(link.href) ? "page" : undefined} className={cn("flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors", active(link.href) ? "bg-accent text-accent-ink" : "text-on-dark hover:bg-white/10")}>
              <link.icon className="size-4 shrink-0" aria-hidden />{link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const KYC_MESSAGE: Record<KycStatus, string | null> = {
  DRAFT: "Upload your KYC documents and submit them for review to start booking.",
  SUBMITTED: "Your documents are with our team for review. We'll notify you once you're approved.",
  UNDER_REVIEW: "Our team is reviewing your documents.",
  RESUBMISSION_REQUIRED: "Our team asked for changes to your KYC. Update your documents and resubmit.",
  REJECTED: "Your KYC wasn't approved. See the note on the KYC page and resubmit.",
  APPROVED: null,
};

function KycBanner({ kind, me }: { kind: PartnerKind; me: PartnerMe }) {
  if (me.profile.suspended) return <div role="alert" className="mb-5 rounded-md bg-danger/10 px-4 py-3 text-sm font-medium text-danger">Your partner account is suspended. Please contact support.</div>;
  const message = KYC_MESSAGE[me.kyc.status];
  if (!message) return null;
  const urgent = ["DRAFT", "RESUBMISSION_REQUIRED", "REJECTED"].includes(me.kyc.status);
  return (
    <div className={cn("mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md px-4 py-3 text-sm print:hidden", urgent ? "bg-accent/20 text-accent-ink" : "bg-brand-soft text-brand")}>
      <span>{message}</span>
      {urgent && <Link href={`/${kind}/kyc`} className="font-semibold underline">Go to KYC</Link>}
    </div>
  );
}

function Shell({ kind, children }: { kind: PartnerKind; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const session = usePartnerSession((state) => state.session);
  const me = useQuery({ queryKey: ["partner-me", session?.user.id], queryFn: () => partnerApi<PartnerMe>("/partner/me"), enabled: !!session, retry: false });
  const { toast, view } = useToasts();
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (hydrated && !session) router.replace(`/partner/login?next=${encodeURIComponent(pathname)}`);
  }, [hydrated, session, pathname, router]);
  // An agent who opens a vendor link (or the reverse) goes to their own portal.
  useEffect(() => {
    if (me.data && me.data.kind !== kind) router.replace(`/${me.data.kind}`);
  }, [me.data, kind, router]);

  const approved = me.data?.kyc.status === "APPROVED" && !me.data.profile.suspended;
  const admin = useMemo(() => {
    if (!me.data) return null;
    const permissions = approved ? PERMISSIONS[kind] : [];
    return {
      me: { id: me.data.user.id, name: me.data.user.name, email: me.data.user.email, roles: [{ key: kind, name: kind === "agent" ? "Agent" : "Vendor" }], permissions },
      can: (...wanted: string[]) => wanted.every((permission) => permissions.includes(permission)),
      toast,
      api: partnerApi,
      upload: (file: File) => { const form = new FormData(); form.append("file", file); return partnerApi<{ url: string }>("/vendor/media", { method: "POST", body: form }); },
      library: false,
    };
  }, [me.data, approved, kind, toast]);

  if (!hydrated || !session || me.isLoading) return <Spinner label="Opening your portal" />;
  if (me.error || !admin || !me.data) {
    return (
      <div className="mx-auto max-w-md p-8">
        <ErrorState error={me.error} onRetry={() => me.refetch()} />
        <button type="button" onClick={async () => { await partnerLogout(); router.replace("/partner/login"); }} className="mt-4 w-full text-sm font-semibold text-brand hover:underline">Sign in with another account</button>
      </div>
    );
  }
  if (me.data.kind !== kind) return <Spinner label="Opening your portal" />;

  const signOut = async () => {
    await partnerLogout();
    router.replace("/partner/login");
  };
  const title = kind === "agent" ? "Agent portal" : "Vendor portal";

  return (
    <AdminContext.Provider value={admin}>
      <PartnerContext.Provider value={{ me: me.data, approved }}>
        <div className="min-h-dvh bg-surface lg:grid lg:grid-cols-[240px_1fr] print:block print:bg-canvas">
          <aside className="sticky top-0 hidden h-dvh overflow-y-auto bg-brand-deep lg:block print:hidden">
            <Link href={`/${kind}`} className="flex items-center gap-2 px-6 py-5 text-on-dark"><span className="grid size-8 place-items-center rounded-md bg-accent text-accent-ink"><Compass className="size-4" /></span><span className="font-display text-lg font-semibold">{title}</span></Link>
            <Sidebar kind={kind} pathname={pathname} />
          </aside>
          <div className="min-w-0">
            <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-line bg-canvas px-4 md:px-6 print:hidden">
              <button type="button" onClick={() => setMenu(true)} aria-label="Open menu" className="grid size-10 place-items-center rounded-md hover:bg-surface lg:hidden"><Menu className="size-5" /></button>
              <p className="hidden truncate text-sm font-semibold sm:block">{me.data.profile.businessName}</p>
              <div className="ml-auto flex items-center gap-1">
                {me.data.wallet && <Link href="/agent/wallet" className="hidden rounded-md px-2 py-1.5 text-sm hover:bg-surface sm:block"><span className="text-ink-muted">Wallet</span> <span className="font-semibold tabular-nums">₹{me.data.wallet.balance.toLocaleString("en-IN")}</span></Link>}
                <NotificationBell />
                <button type="button" onClick={signOut} aria-label="Sign out" className="grid size-10 place-items-center rounded-md text-ink-muted hover:bg-surface hover:text-danger"><LogOut className="size-5" /></button>
              </div>
            </header>
            <main className="mx-auto max-w-[1400px] p-4 md:p-6 print:p-0">
              <KycBanner kind={kind} me={me.data} />
              {children}
            </main>
          </div>
        </div>
        <Dialog open={menu} onOpenChange={setMenu}>
          <SheetContent aria-describedby={undefined} className="left-0 right-auto bg-brand-deep">
            <div className="flex items-center justify-between px-4 py-4 text-on-dark"><DialogTitle className="font-display text-lg font-semibold">{title}</DialogTitle><DialogPrimitive.Close aria-label="Close menu" className="grid size-10 place-items-center rounded-md hover:bg-white/10"><X className="size-5" /></DialogPrimitive.Close></div>
            <div className="overflow-y-auto"><Sidebar kind={kind} pathname={pathname} onNavigate={() => setMenu(false)} /></div>
          </SheetContent>
        </Dialog>
        {view}
      </PartnerContext.Provider>
    </AdminContext.Provider>
  );
}

export function PartnerShell({ kind, children }: { kind: PartnerKind; children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: false, retry: (count, error) => count < 1 && !(error instanceof Error && /not found|isn't registered|approved/i.test(error.message)) } } }));
  return <QueryClientProvider client={client}><Shell kind={kind}>{children}</Shell></QueryClientProvider>;
}

/** Wraps actions that need an approved account; shows why they're unavailable otherwise. */
export function RequireApproved({ children, what }: { children: ReactNode; what: string }) {
  const { approved, me } = usePartner();
  if (approved) return <>{children}</>;
  return (
    <div className="rounded-lg bg-canvas p-8 text-center shadow-card">
      <IdCard className="mx-auto size-8 text-ink-muted" aria-hidden />
      <p className="mt-3 font-semibold">{what} once your account is approved.</p>
      <p className="mt-1 text-sm text-ink-muted">{me.profile.suspended ? "Your account is suspended." : "Complete your KYC verification to get approved."}</p>
      {!me.profile.suspended && <Link href={`/${me.kind}/kyc`} className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">Go to KYC</Link>}
    </div>
  );
}

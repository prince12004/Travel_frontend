"use client";

import { useQuery } from "@tanstack/react-query";
import { Bell, CalendarCheck, CreditCard, FileText, Heart, LayoutDashboard, LogOut, MessageSquare, UserRound, Star, LifeBuoy } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { api } from "@/lib/api";
import { useHydrated } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const links = [
  { href: "/my-account", label: "Dashboard", icon: LayoutDashboard },
  { href: "/my-account/profile", label: "Profile", icon: UserRound },
  { href: "/my-account/bookings", label: "My Bookings", icon: CalendarCheck },
  { href: "/my-account/enquiries", label: "Enquiries", icon: MessageSquare },
  { href: "/my-account/favourites", label: "Favourites", icon: Heart },
  { href: "/my-account/reviews", label: "Reviews", icon: Star },
  { href: "/my-account/payments", label: "Payments", icon: CreditCard },
  { href: "/my-account/invoices", label: "Invoices", icon: FileText },
  { href: "/my-account/notifications", label: "Notifications", icon: Bell },
  { href: "/my-account/support", label: "Help & Support", icon: LifeBuoy },
];

/** Account pages require a session; guests are sent to log in and brought back. */
export function AccountShell({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const session = useSession((state) => state.session);
  const setSession = useSession((state) => state.setSession);
  const pathname = usePathname();
  const router = useRouter();
  const { data: notifications } = useQuery({ queryKey: ["notifications", session?.user.email], queryFn: () => api.notifications.list(), enabled: !!session });
  const unread = notifications?.filter((item) => !item.read).length ?? 0;

  // Set on deliberate logout, so the guard below doesn't bounce the user to the login page.
  const loggingOut = useRef(false);

  useEffect(() => {
    if (hydrated && !session && !loggingOut.current) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [hydrated, session, pathname, router]);

  if (!hydrated || !session) return <div className="container-page py-20"><div className="h-64 animate-pulse rounded-lg bg-surface" aria-label="Loading your account" /></div>;

  const active = (href: string) => (href === "/my-account" ? pathname === href : pathname.startsWith(href));

  return (
    <div className="bg-surface">
      <div className="container-page grid gap-6 py-8 md:py-12 lg:grid-cols-[240px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start print:hidden">
          <div className="mb-4 hidden rounded-lg bg-canvas p-5 shadow-card lg:block">
            <p className="text-xs text-ink-muted">Signed in as</p>
            <p className="truncate font-bold">{session.user.name}</p>
            <p className="truncate text-xs text-ink-muted">{session.user.email}</p>
          </div>
          <nav aria-label="Account" className="no-scrollbar -mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
            <ul className="flex gap-1 lg:flex-col lg:rounded-lg lg:bg-canvas lg:p-2 lg:shadow-card">
              {links.map((link) => (
                <li key={link.href} className="shrink-0">
                  <Link href={link.href} aria-current={active(link.href) ? "page" : undefined} className={cn("flex h-10 items-center gap-2.5 rounded-md px-3 text-sm font-semibold transition-colors", active(link.href) ? "bg-brand text-on-dark" : "bg-canvas text-ink hover:bg-brand-soft hover:text-brand lg:bg-transparent")}>
                    <link.icon className="size-4" aria-hidden />{link.label}
                    {link.href.endsWith("notifications") && unread > 0 && <span className="ml-auto rounded-full bg-accent px-1.5 text-xs text-accent-ink">{unread}</span>}
                  </Link>
                </li>
              ))}
              <li className="shrink-0 lg:mt-1 lg:border-t lg:border-line lg:pt-1">
                <button type="button" onClick={() => { loggingOut.current = true; void api.auth.logout().catch(() => {}); setSession(null); router.replace("/"); }} className="flex h-10 w-full items-center gap-2.5 rounded-md bg-canvas px-3 text-sm font-semibold text-ink-muted hover:text-danger lg:bg-transparent"><LogOut className="size-4" aria-hidden />Log out</button>
              </li>
            </ul>
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

export function AccountHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 print:hidden">
      <div><h1 className="font-display text-3xl font-semibold">{title}</h1>{description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}</div>
      {action}
    </div>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-lg bg-canvas p-5 shadow-card md:p-6", className)}>{children}</div>;
}

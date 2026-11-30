"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { NavItem, SiteSettings } from "@travel/types";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, Phone, Search, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTitle, SheetContent } from "@/components/ui/dialog";
import { useHydrated } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { SiteSearch, type SearchEntry } from "./site-search";

function hrefPath(href: string) {
  return href.split("?")[0];
}

function useIsActive() {
  const pathname = usePathname();
  return (item: NavItem): boolean => {
    const path = hrefPath(item.href);
    if (path === "/") return pathname === "/";
    return pathname === path || pathname.startsWith(`${path}/`) || !!item.children?.some((child) => hrefPath(child.href) === pathname);
  };
}

function DesktopItem({ item, className }: { item: NavItem; className?: string }) {
  const isActive = useIsActive();
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hasMenu = !!item.children?.length;
  const active = isActive(item);

  const show = () => { clearTimeout(timer.current); setOpen(true); };
  const hide = () => { timer.current = setTimeout(() => setOpen(false), 120); };
  useEffect(() => () => clearTimeout(timer.current), []);

  const label = (
    <>
      {item.label}
      {hasMenu && <ChevronDown className={cn("size-3.5 text-ink-muted transition-transform duration-200", open && "rotate-180")} aria-hidden />}
      <span className={cn("absolute inset-x-1.5 bottom-0 h-0.5 origin-left scale-x-0 bg-accent transition-transform duration-200 group-hover:scale-x-100 min-[1440px]:inset-x-2.5", (open || active) && "scale-x-100")} />
    </>
  );
  const itemClass = cn(
    "group relative flex h-[72px] items-center gap-1 whitespace-nowrap px-1.5 text-[13px] font-semibold transition-colors hover:text-brand min-[1440px]:px-2.5 min-[1440px]:text-sm",
    active ? "text-brand" : "text-ink",
    item.highlight && "text-brand",
  );

  return (
    <li
      className={cn("relative", className)}
      onMouseEnter={hasMenu ? show : undefined}
      onMouseLeave={hasMenu ? hide : undefined}
      onFocus={hasMenu ? show : undefined}
      onBlur={hasMenu ? hide : undefined}
      onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
    >
      {hasMenu ? (
        <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((value) => !value)} className={itemClass}>{label}</button>
      ) : (
        <Link href={item.href} aria-current={active ? "page" : undefined} className={itemClass}>{label}</Link>
      )}
      <AnimatePresence>
        {open && hasMenu && (
          <motion.ul
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 top-full z-50 w-64 rounded-b-lg border border-t-0 border-line bg-canvas p-2 shadow-panel"
          >
            {item.children!.map((child) => (
              <li key={child.href + child.label}>
                <Link href={child.href} onClick={() => setOpen(false)} className="block rounded-md px-3 py-2.5 text-sm text-ink transition-colors hover:bg-brand-soft hover:text-brand">{child.label}</Link>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

function MobileMenu({ nav, site, open, onOpenChange }: { nav: NavItem[]; site: SiteSettings; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const isActive = useIsActive();
  const session = useSession((state) => state.session);
  const close = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <SheetContent aria-describedby={undefined}>
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <DialogTitle className="font-display text-lg font-semibold text-brand">Menu</DialogTitle>
          <DialogPrimitive.Close aria-label="Close menu" className="grid size-11 place-items-center rounded-md hover:bg-surface"><X className="size-5" /></DialogPrimitive.Close>
        </div>
        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-2 py-2">
          <ul>
            {nav.map((item) => {
              const isOpen = expanded === item.label;
              const active = isActive(item);
              return (
                <li key={item.label} className="border-b border-line last:border-b-0">
                  {item.children ? (
                    <button type="button" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : item.label)} className={cn("flex min-h-13 w-full items-center justify-between px-3 py-3 text-left text-base font-semibold", active && "text-brand")}>
                      {item.label}
                      <ChevronDown className={cn("size-4 text-brand transition-transform", isOpen && "rotate-180")} />
                    </button>
                  ) : (
                    <Link href={item.href} onClick={close} aria-current={active ? "page" : undefined} className={cn("flex min-h-13 items-center px-3 py-3 text-base font-semibold", active && "text-brand")}>{item.label}</Link>
                  )}
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.ul initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                        {item.children!.map((child) => (
                          <li key={child.href + child.label}><Link href={child.href} onClick={close} className="block min-h-11 rounded-md px-5 py-2.5 text-sm text-ink-muted hover:bg-brand-soft hover:text-brand">{child.label}</Link></li>
                        ))}
                        <li className="h-2" aria-hidden />
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="grid grid-cols-2 gap-2 border-t border-line p-4">
          <Button variant="outline" asChild><Link href="/my-account/bookings" onClick={close}>My Bookings</Link></Button>
          <Button asChild><Link href={session ? "/my-account" : "/login"} onClick={close}>{session ? "My Account" : "Login / Sign Up"}</Link></Button>
          {site.phone && <Button variant="subtle" className="col-span-2" asChild><a href={site.phoneHref || undefined}><Phone /> {site.phone}</a></Button>}
        </div>
      </SheetContent>
    </Dialog>
  );
}

export function SiteHeader({ nav, site, searchEntries }: { nav: NavItem[]; site: SiteSettings; searchEntries: SearchEntry[] }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const session = useSession((state) => state.session);
  const hydrated = useHydrated();
  const pathname = usePathname();
  const primary = nav.filter((item) => !item.secondary);
  const secondary = nav.filter((item) => item.secondary);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className={cn("sticky top-0 z-40 border-b bg-canvas transition-shadow duration-200 print:hidden", scrolled ? "border-transparent shadow-card" : "border-line")}>
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-3 px-4 md:px-8 xl:h-[72px]">
        <Logo site={site} />
        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center">
            {primary.map((item) => <DesktopItem key={item.label} item={item} />)}
            {secondary.map((item) => <DesktopItem key={item.label} item={item} className="hidden min-[1440px]:block" />)}
            {secondary.length > 0 && <DesktopItem item={{ label: "More", href: secondary[0].href, children: secondary }} className="min-[1440px]:hidden" />}
          </ul>
        </nav>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Search the site" onClick={() => setSearchOpen(true)} className="grid size-11 place-items-center rounded-md text-brand hover:bg-brand-soft">
            <Search className="size-5" />
          </button>
          <div className="hidden items-center gap-1 xl:flex">
            <Button variant="ghost" size="sm" className="px-2 min-[1440px]:px-3.5" asChild><Link href="/my-account/bookings">My Bookings</Link></Button>
            {hydrated && session ? (
              <Button variant="primary" size="sm" asChild><Link href="/my-account"><UserRound /> {session.user.name.split(" ")[0]}</Link></Button>
            ) : (
              <Button variant="primary" size="sm" asChild><Link href="/login">Login / Sign Up</Link></Button>
            )}
          </div>
          <button type="button" aria-label="Open menu" onClick={() => setMenuOpen(true)} className="grid size-11 place-items-center rounded-md text-brand hover:bg-brand-soft xl:hidden">
            <Menu className="size-6" />
          </button>
        </div>
      </div>
      <MobileMenu nav={nav} site={site} open={menuOpen} onOpenChange={setMenuOpen} />
      <SiteSearch entries={searchEntries} open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  );
}

"use client";

import { CalendarCheck, CheckCircle2, Clock, Heart, MessageSquare, Plane, Wallet } from "lucide-react";
import Link from "next/link";
import { AccountHeading, Panel } from "@/components/account/account-shell";
import { StatusBadge } from "@/components/account/status-badge";
import { useMyBookings, useMyLeads } from "@/components/account/use-account";
import { EmptyState } from "@/components/site/empty-state";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { useSession } from "@/lib/session";
import { useBuilder, useFavourites } from "@/lib/stores";

export default function AccountDashboard() {
  const user = useSession((state) => state.session!.user);
  const { data: bookings = [] } = useMyBookings();
  const { data: leads = [] } = useMyLeads();
  const favourites = useFavourites((state) => state.items.length);
  const savedPackages = useBuilder((state) => state.saved.length);
  const today = new Date().toISOString().slice(0, 10);
  const live = bookings.filter((booking) => !["Cancelled", "Refunded"].includes(booking.status));
  const upcoming = live.filter((booking) => (booking.travelStart ?? "") >= today);
  const completed = bookings.filter((booking) => booking.status === "Confirmed" && (booking.travelEnd ?? booking.travelStart ?? "9999") < today);
  const pending = bookings.filter((booking) => booking.status === "Pending Payment");

  const stats = [
    { label: "Total bookings", value: bookings.length, icon: CalendarCheck, href: "/my-account/bookings" },
    { label: "Upcoming trips", value: upcoming.length, icon: Plane, href: "/my-account/bookings" },
    { label: "Completed trips", value: completed.length, icon: CheckCircle2, href: "/my-account/bookings" },
    { label: "Pending payments", value: pending.length, icon: Wallet, href: "/my-account/payments" },
    { label: "Enquiries", value: leads.length, icon: MessageSquare, href: "/my-account/enquiries" },
    { label: "Saved", value: favourites + savedPackages, icon: Heart, href: "/my-account/favourites" },
  ];

  return (
    <>
      <AccountHeading title={`Hello, ${user.name.split(" ")[0]}`} description="Here's everything about your trips in one place." />
      {(!user.mobileVerified || !user.emailVerified) && (
        <Panel className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-accent">
          <p className="text-sm"><strong>Secure your account.</strong> Verify your {!user.mobileVerified ? "mobile number" : "email"} to receive booking updates.</p>
          <Button size="sm" asChild><Link href={`/verify-otp?channel=${!user.mobileVerified ? "mobile" : "email"}&next=/my-account`}>Verify now</Link></Button>
        </Panel>
      )}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {stats.map((stat) => (
          <li key={stat.label}>
            <Link href={stat.href} className="block rounded-lg bg-canvas p-5 shadow-card transition-transform hover:-translate-y-0.5">
              <stat.icon className="size-5 text-brand" aria-hidden />
              <p className="mt-3 text-3xl font-bold tabular-nums">{stat.value}</p>
              <p className="text-sm text-ink-muted">{stat.label}</p>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel>
          <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Upcoming trips</h2><Link href="/my-account/bookings" className="text-sm font-semibold text-brand hover:underline">All bookings</Link></div>
          {upcoming.length === 0 ? (
            <EmptyState icon={Plane} title="No upcoming trips" action={<Button asChild size="sm"><Link href="/holidays">Find a holiday</Link></Button>}>When you book, your trips will appear here.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">{upcoming.slice(0, 4).map((booking) => <li key={booking.id}><Link href={`/my-account/bookings/${booking.reference}`} className="flex items-center justify-between gap-3 py-3 hover:text-brand"><span className="min-w-0"><span className="block truncate font-semibold">{booking.title}</span><span className="text-xs text-ink-muted">{booking.travelStart ? formatDate(booking.travelStart) : ""} · {booking.reference}</span></span><StatusBadge status={booking.status} /></Link></li>)}</ul>
          )}
        </Panel>
        <Panel>
          <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Recent enquiries</h2><Link href="/my-account/enquiries" className="text-sm font-semibold text-brand hover:underline">All enquiries</Link></div>
          {leads.length === 0 ? (
            <EmptyState icon={MessageSquare} title="No enquiries yet">Enquiries you send with this email or mobile number appear here.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">{leads.slice(0, 4).map((lead) => <li key={lead.id} className="flex items-center justify-between gap-3 py-3"><span className="min-w-0"><span className="block truncate font-semibold">{lead.topic ?? lead.type.replace(/-/g, " ")}</span><span className="text-xs text-ink-muted">{formatDate(lead.createdAt)} · {lead.reference}</span></span><span className="flex items-center gap-1 text-xs font-semibold text-brand"><Clock className="size-3.5" aria-hidden />{lead.status}</span></li>)}</ul>
          )}
        </Panel>
      </div>
    </>
  );
}

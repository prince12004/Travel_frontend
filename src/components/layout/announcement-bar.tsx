"use client";

import { Headset, Phone, Tag } from "lucide-react";
import Link from "next/link";
import type { SiteSettings } from "@travel/types";
import { useHydrated } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import { useExperience } from "./experience-provider";

export function AnnouncementBar({ site }: { site: SiteSettings }) {
  const { setDialog } = useExperience();
  const session = useSession((state) => state.session);
  const hydrated = useHydrated();
  return (
    <div className="bg-brand-deep text-xs text-on-dark print:hidden">
      <div className="container-page flex h-9 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-5">
          <Link href={site.announcement.offerHref} className="flex items-center gap-1.5 truncate hover:text-accent">
            <Tag className="size-3.5 shrink-0 text-accent" aria-hidden />
            <span className="truncate">{site.announcement.offerText}</span>
          </Link>
          <Link href="/offers" className="hidden hover:text-accent md:block">{site.announcement.secondaryText}</Link>
        </div>
        <div className="flex shrink-0 items-center gap-5">
          <button type="button" onClick={() => setDialog({ kind: "callback", topic: "Customer support" })} className="hidden items-center gap-1.5 hover:text-accent md:flex">
            <Headset className="size-3.5" aria-hidden /> Customer Support
          </button>
          {site.phone && <a href={site.phoneHref || undefined} className="flex items-center gap-1.5 font-semibold hover:text-accent"><Phone className="size-3.5" aria-hidden /> {site.phone}</a>}
          {hydrated && session ? (
            <Link href="/my-account" className="hidden hover:text-accent sm:block">Hi, {session.user.name.split(" ")[0]}</Link>
          ) : (
            <Link href="/login" className="hidden hover:text-accent sm:block">Login / Sign Up</Link>
          )}
        </div>
      </div>
    </div>
  );
}

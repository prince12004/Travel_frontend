"use client";

import type { FooterColumn, SiteSettings, SocialLink } from "@travel/types";
import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

const socialPaths: Record<SocialLink["network"], string> = {
  facebook: "M14 9h3V5h-3c-2.8 0-5 2.2-5 5v2H6v4h3v6h4v-6h3l1-4h-4v-2c0-.6.4-1 1-1z",
  instagram: "M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.25-3.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z",
  x: "M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z",
  youtube: "M22.5 7.2a2.8 2.8 0 0 0-2-2C18.8 4.7 12 4.7 12 4.7s-6.8 0-8.5.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 1 12a29 29 0 0 0 .5 4.8 2.8 2.8 0 0 0 2 2c1.7.5 8.5.5 8.5.5s6.8 0 8.5-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 23 12a29 29 0 0 0-.5-4.8zM9.8 15.3V8.7l5.7 3.3-5.7 3.3z",
  linkedin: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4v11H3v-11zm6.5 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6v5.4h-4v-4.8c0-1.2 0-2.6-1.6-2.6s-1.9 1.2-1.9 2.5v4.9h-4v-11z",
};

const paymentMethods = ["VISA", "Mastercard", "RuPay", "UPI", "Amex", "Net Banking"];

/** Desktop grid: the brand block plus one track per column (Admin allows up to six). */
const GRID: Record<number, string> = {
  0: "lg:grid-cols-1",
  1: "lg:grid-cols-[1.7fr_1fr]",
  2: "lg:grid-cols-[1.7fr_repeat(2,1fr)]",
  3: "lg:grid-cols-[1.7fr_repeat(3,1fr)]",
  4: "lg:grid-cols-[1.7fr_repeat(4,1fr)]",
  5: "lg:grid-cols-[1.4fr_repeat(5,1fr)]",
  6: "lg:grid-cols-[1.2fr_repeat(6,1fr)]",
};

export function SiteFooter({ site, columns }: { site: SiteSettings; columns: FooterColumn[] }) {
  return (
    <footer className="bg-brand-deep text-on-dark-muted print:hidden">
      <div className={cn("container-page grid gap-10 py-14 sm:grid-cols-2 lg:gap-8 lg:py-16", GRID[Math.min(columns.length, 6)])}>
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo site={site} tone="dark" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed">{site.description}</p>
          {site.social.length > 0 && (
            <ul className="mt-5 flex gap-2">
              {site.social.map((social) => (
                <li key={social.network}>
                  <a href={social.href} target="_blank" rel="noreferrer" aria-label={social.network} className="grid size-10 place-items-center rounded-md border border-line-dark text-on-dark transition-colors hover:border-accent hover:bg-accent hover:text-accent-ink">
                    <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden><path d={socialPaths[social.network]} /></svg>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-on-dark">{column.title}</h3>
            <ul className="mt-4 space-y-1">
              {column.links.map((link) => (
                <li key={link.href + link.label}><Link href={link.href} className="inline-block min-h-8 py-1 text-sm transition-colors hover:text-accent">{link.label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-line-dark">
        <div className="container-page grid gap-6 py-7 lg:grid-cols-2 lg:items-center">
          <ul className="flex flex-col gap-2.5 text-sm sm:flex-row sm:flex-wrap sm:gap-x-6">
            {site.phone && <li><a href={site.phoneHref || undefined} className="flex items-center gap-2 hover:text-accent"><Phone className="size-4 shrink-0" aria-hidden /> {site.phone}</a></li>}
            {site.email && <li><a href={`mailto:${site.email}`} className="flex items-center gap-2 break-all hover:text-accent"><Mail className="size-4 shrink-0" aria-hidden /> {site.email}</a></li>}
            {site.address && <li className="flex items-center gap-2"><MapPin className="size-4 shrink-0" aria-hidden /> {site.address}</li>}
          </ul>
          <ul aria-label="Accepted payment methods" className="flex flex-wrap gap-2 lg:justify-end">
            {paymentMethods.map((method) => <li key={method} className="rounded-sm bg-canvas px-2.5 py-1 text-xs font-bold text-brand-deep">{method}</li>)}
          </ul>
        </div>
      </div>

      <div className="border-t border-line-dark">
        <div className="container-page flex flex-col gap-2 py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name} {site.suffix}. {site.copyright}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/partner/register" className="hover:text-accent">Become a partner</Link>
            <Link href="/partner/login" className="hover:text-accent">Partner login</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

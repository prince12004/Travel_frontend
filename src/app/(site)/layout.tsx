import type { ReactNode } from "react";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { AccountSync } from "@/components/account/account-sync";
import { ChatWidget } from "@/components/layout/chat-widget";
import { SetupPending } from "@/components/layout/setup-pending";
import { ExperienceProvider } from "@/components/layout/experience-provider";
import { SiteDialogs } from "@/components/layout/site-dialogs";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import type { SearchEntry } from "@/components/layout/site-search";
import { api } from "@/lib/api";

/** Content refreshes hourly, and immediately when staff change it in Admin (on-demand revalidation). */
export const revalidate = 3600;

async function searchEntries(): Promise<SearchEntry[]> {
  const [destinations, packages, properties, posts] = await Promise.all([api.destinations.list(), api.packages.list(), api.properties.list(), api.blogs.list()]);
  const popular: SearchEntry[] = [
    { label: "Search flights", href: "/flights", group: "Popular" },
    { label: "Make your own package", href: "/custom-holiday-package", group: "Popular" },
    { label: "Honeymoon packages", href: "/honeymoon-packages", group: "Popular" },
    { label: "Villas with private pools", href: "/villas", group: "Popular" },
    { label: "Visa assistance", href: "/visa", group: "Popular" },
    { label: "Offers", href: "/offers", group: "Popular" },
  ];
  return [
    ...popular,
    ...destinations.map((item) => ({ label: item.name, href: `/destinations/${item.slug}`, group: `Destination · ${item.region}`, keywords: `${item.country} ${item.tagline}` })),
    ...packages.map((item) => ({ label: item.title, href: `/packages/${item.slug}`, group: `Package · ${item.nights}N/${item.days}D`, keywords: `${item.destination} ${item.categories.join(" ")}` })),
    ...properties.map((item) => ({ label: item.name, href: `/${item.type}s/${item.slug}`, group: `${item.type[0].toUpperCase()}${item.type.slice(1)} · ${item.city}`, keywords: item.country })),
    ...posts.map((item) => ({ label: item.title, href: `/blogs/${item.slug}`, group: "Blog" })),
    ...["Forex", "Travel Insurance", "Group Tours", "Contact Us", "FAQs", "About Us"].map((label) => ({ label, href: `/${label.toLowerCase().replace(/\s+/g, "-")}`, group: "Page" })),
  ];
}

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const readiness = await api.cms.readiness();
  const site = readiness.ready ? await api.cms.site() : null;
  if (!readiness.ready || !site) return <SetupPending missing={readiness} />;
  const [nav, footer, entries] = await Promise.all([api.cms.navigation(), api.cms.footer(), searchEntries()]);
  return (
    <ExperienceProvider>
      <AnnouncementBar site={site} />
      <SiteHeader nav={nav} site={site} searchEntries={entries} />
      <main id="main">{children}</main>
      <SiteFooter site={site} columns={footer} />
      <SiteDialogs />
      <ChatWidget />
      <AccountSync />
    </ExperienceProvider>
  );
}

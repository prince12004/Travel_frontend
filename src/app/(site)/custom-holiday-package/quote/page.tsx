import type { Metadata } from "next";
import { QuoteSheet } from "@/components/builder/quote-sheet";
import { api } from "@/lib/api";
import { siteSettings } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Your holiday quote", description: "Printable quote for your custom holiday package.", path: "/custom-holiday-package/quote", noindex: true });

export default async function QuotePage() {
  const [site, properties] = await Promise.all([siteSettings(), api.properties.list()]);
  return <div className="container-page max-w-4xl py-8 print:max-w-none print:py-0"><QuoteSheet site={site} properties={properties} /></div>;
}

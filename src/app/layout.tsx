import type { Metadata } from "next";
import { Figtree, Source_Serif_4 } from "next/font/google";
import type { ReactNode } from "react";
import { api } from "@/lib/api";
import { siteUrl } from "@/lib/seo";
import "./globals.css";

const body = Figtree({ subsets: ["latin", "latin-ext"], variable: "--font-body", display: "swap" });
const heading = Source_Serif_4({ subsets: ["latin"], variable: "--font-heading", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  // Company name and description come from Admin → Settings; nothing is assumed before they're set.
  const site = await api.cms.site().catch(() => null);
  const brand = site ? `${site.name} ${site.suffix}`.trim() : "Travel";
  return {
    metadataBase: new URL(siteUrl),
    title: { default: brand, template: `%s | ${brand}` },
    description: site?.description,
    openGraph: { siteName: brand, locale: "en_IN", type: "website" },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${body.variable} ${heading.variable}`}>
      <body id="top">{children}</body>
    </html>
  );
}

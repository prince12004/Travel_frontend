import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: { default: "Vendor portal", template: "%s · Vendor portal" }, robots: { index: false, follow: false } };

export default function VendorRootLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-surface">{children}</div>;
}

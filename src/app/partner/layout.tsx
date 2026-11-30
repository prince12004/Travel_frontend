import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: { default: "Partner portal", template: "%s · Partner portal" }, robots: { index: false, follow: false } };

export default function PartnerAuthLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-surface">{children}</div>;
}

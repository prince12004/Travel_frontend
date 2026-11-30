import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: { default: "Agent portal", template: "%s · Agent portal" }, robots: { index: false, follow: false } };

export default function AgentRootLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-surface">{children}</div>;
}

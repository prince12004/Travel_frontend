import type { ReactNode } from "react";
import { PartnerShell } from "@/components/partner/shell";

export default function AgentPanelLayout({ children }: { children: ReactNode }) {
  return <PartnerShell kind="agent">{children}</PartnerShell>;
}

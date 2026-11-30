import type { ReactNode } from "react";
import { PartnerShell } from "@/components/partner/shell";

export default function VendorPanelLayout({ children }: { children: ReactNode }) {
  return <PartnerShell kind="vendor">{children}</PartnerShell>;
}

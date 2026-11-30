"use client";

import { PartnerList } from "@/components/admin/partners";
import { RequirePermission } from "@/components/admin/shell";

export default function AgentsPage() {
  return <RequirePermission permission="agents.read"><PartnerList kind="agent" /></RequirePermission>;
}

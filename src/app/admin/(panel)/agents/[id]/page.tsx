"use client";

import { use } from "react";
import { PartnerDetail } from "@/components/admin/partners";
import { RequirePermission } from "@/components/admin/shell";

export default function PartnerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <RequirePermission permission="agents.read"><PartnerDetail kind="agent" id={id} /></RequirePermission>;
}

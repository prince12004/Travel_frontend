"use client";

import { use } from "react";
import { PartnerDetail } from "@/components/admin/partners";
import { RequirePermission } from "@/components/admin/shell";

export default function PartnerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <RequirePermission permission="vendors.read"><PartnerDetail kind="vendor" id={id} /></RequirePermission>;
}

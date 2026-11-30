"use client";

import { PartnerList } from "@/components/admin/partners";
import { RequirePermission } from "@/components/admin/shell";

export default function VendorsPage() {
  return <RequirePermission permission="vendors.read"><PartnerList kind="vendor" /></RequirePermission>;
}

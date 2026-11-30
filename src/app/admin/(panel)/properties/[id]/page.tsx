"use client";

import { use } from "react";
import { PropertyEditor } from "@/components/catalog/property-editor";
import { RequirePermission } from "@/components/admin/shell";

export default function PropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <RequirePermission permission="catalog.read"><PropertyEditor key={id} id={id} mode="admin" /></RequirePermission>;
}

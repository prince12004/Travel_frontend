"use client";

import { use } from "react";
import { PropertyEditor } from "@/components/catalog/property-editor";
import { RequireApproved } from "@/components/partner/shell";

export default function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const editor = <PropertyEditor key={id} id={id} mode="vendor" />;
  return id === "new" ? <RequireApproved what="You can add listings">{editor}</RequireApproved> : editor;
}

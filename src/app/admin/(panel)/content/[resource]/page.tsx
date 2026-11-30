"use client";

import { use } from "react";
import { ResourceList } from "@/components/admin/resource";

export default function ResourceListPage({ params }: { params: Promise<{ resource: string }> }) {
  const { resource } = use(params);
  return <ResourceList key={resource} resourceKey={resource} />;
}

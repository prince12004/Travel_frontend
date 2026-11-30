"use client";

import { use } from "react";
import { ResourceForm } from "@/components/admin/resource";

export default function ResourceFormPage({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = use(params);
  return <ResourceForm key={`${resource}:${id}`} resourceKey={resource} id={decodeURIComponent(id)} />;
}

"use client";

import { use } from "react";
import { PageHeader } from "@/components/admin/ui";
import { RequesterTicket } from "@/components/support/tickets";
import { partnerSupport } from "@/lib/partner-support";

export default function TicketPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  return (
    <>
      <PageHeader title="Support" />
      <RequesterTicket adapter={partnerSupport} reference={reference} basePath="/vendor/support" queryKey="vendor-tickets" />
    </>
  );
}

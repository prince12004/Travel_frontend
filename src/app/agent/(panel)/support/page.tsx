"use client";

import { PageHeader } from "@/components/admin/ui";
import { TicketsHome } from "@/components/support/tickets";
import { partnerSupport } from "@/lib/partner-support";

export default function SupportPage() {
  return (
    <>
      <PageHeader title="Support" description="Ask our partner team about bookings, payments, payouts or your account." />
      <TicketsHome adapter={partnerSupport} basePath="/agent/support" queryKey="agent-tickets" categories={["booking", "payment", "account", "other"]} />
    </>
  );
}

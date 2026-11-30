"use client";

import { use } from "react";
import { AccountHeading } from "@/components/account/account-shell";
import { RequesterTicket } from "@/components/support/tickets";
import { api } from "@/lib/api";

export default function TicketPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  return (
    <>
      <AccountHeading title="Help & Support" />
      <RequesterTicket adapter={api.support} reference={reference} basePath="/my-account/support" queryKey="my-tickets" />
    </>
  );
}

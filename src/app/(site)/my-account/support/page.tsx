"use client";

import { AccountHeading } from "@/components/account/account-shell";
import { TicketsHome } from "@/components/support/tickets";
import { api } from "@/lib/api";

export default function SupportPage() {
  return (
    <>
      <AccountHeading title="Help & Support" description="Questions about a booking, payment or your account. Our team replies here and by notification." />
      <TicketsHome adapter={api.support} basePath="/my-account/support" queryKey="my-tickets" categories={["booking", "payment", "account", "other"]} />
    </>
  );
}

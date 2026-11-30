import type { Metadata } from "next";
import { PaymentPanel } from "@/components/booking/payment-panel";
import { Unavailable } from "@/components/booking/booking-form";

export const metadata: Metadata = { title: "Payment" };

export default async function PaymentPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  if (!ref) return <Unavailable title="No booking selected" back={{ href: "/booking", label: "Your bookings" }}>Open a booking to pay for it.</Unavailable>;
  return <PaymentPanel reference={ref} />;
}

import type { Metadata } from "next";
import { ConfirmationPanel } from "@/components/booking/confirmation-panel";
import { Unavailable } from "@/components/booking/booking-form";

export const metadata: Metadata = { title: "Booking confirmation" };

export default async function ConfirmationPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  if (!ref) return <Unavailable title="No booking selected" back={{ href: "/booking", label: "Your bookings" }}>Open a booking to see its status.</Unavailable>;
  return <ConfirmationPanel reference={ref} />;
}

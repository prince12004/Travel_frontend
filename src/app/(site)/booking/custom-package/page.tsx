import type { Metadata } from "next";
import { CustomPackageBooking } from "@/components/booking/custom-package-booking";
import { BookingSteps } from "@/components/booking/booking-form";
import { api } from "@/lib/api";

export const metadata: Metadata = { title: "Book your custom package" };

export default async function CustomPackageBookingPage() {
  const properties = await api.properties.list();
  return (
    <>
      <BookingSteps current={1} />
      <h1 className="mb-6 font-display text-3xl font-semibold">Review your custom package</h1>
      <CustomPackageBooking properties={properties} />
    </>
  );
}

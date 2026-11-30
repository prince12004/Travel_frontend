import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Booking", robots: { index: false, follow: false } };

export default function BookingLayout({ children }: { children: ReactNode }) {
  return <div className="container-page py-8 md:py-12">{children}</div>;
}

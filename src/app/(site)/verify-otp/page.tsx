import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { OtpForm } from "@/components/auth/forms";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Verify your details", description: "Verify your mobile number or email.", path: "/verify-otp", noindex: true });

export default function Page() {
  return (
    <AuthCard title="Verify your details" subtitle="Verification keeps your account and bookings secure." footer={<>Need help? <Link href="/contact-us" className="font-semibold text-brand hover:underline">Contact support</Link></>}>
      <Suspense><OtpForm /></Suspense>
    </AuthCard>
  );
}

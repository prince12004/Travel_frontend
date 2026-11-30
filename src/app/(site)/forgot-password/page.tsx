import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/forms";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Forgot your password?", description: "Reset your password.", path: "/forgot-password", noindex: true });

export default function Page() {
  return (
    <AuthCard title="Forgot your password?" subtitle="Enter your email and we'll send you a reset link." footer={<>Remembered it? <Link href="/login" className="font-semibold text-brand hover:underline">Back to log in</Link></>}>
      <Suspense><ForgotPasswordForm /></Suspense>
    </AuthCard>
  );
}

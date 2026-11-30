import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/forms";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Choose a new password", description: "Set a new password.", path: "/reset-password", noindex: true });

export default function Page() {
  return (
    <AuthCard title="Choose a new password" subtitle="Your new password must be different from the old one." footer={<>Link expired? <Link href="/forgot-password" className="font-semibold text-brand hover:underline">Request a new one</Link></>}>
      <Suspense><ResetPasswordForm /></Suspense>
    </AuthCard>
  );
}

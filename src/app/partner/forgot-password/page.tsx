import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminAuthFrame, AdminForgot } from "@/components/admin/login";

export const metadata: Metadata = { title: "Reset password" };

export default function PartnerForgotPage() {
  return (
    <AdminAuthFrame label="Partners" title="Reset your password" footer={<Link href="/partner/login" className="font-semibold text-brand hover:underline">Back to sign in</Link>}>
      <p className="mb-4 text-sm text-ink-muted">We&apos;ll email a reset link to your registered address.</p>
      <Suspense><AdminForgot /></Suspense>
    </AdminAuthFrame>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminAuthFrame, AdminForgot, backToLogin } from "@/components/admin/login";

export const metadata: Metadata = { title: "Reset password" };

export default function AdminForgotPage() {
  return (
    <AdminAuthFrame title="Reset your password" footer={backToLogin}>
      <p className="mb-4 text-sm text-ink-muted">We&apos;ll email a reset link to your work address. The link opens the password reset page.</p>
      <Suspense><AdminForgot /></Suspense>
    </AdminAuthFrame>
  );
}

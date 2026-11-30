import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminAuthFrame, AdminLoginForm } from "@/components/admin/login";

export const metadata: Metadata = { title: "Sign in" };

export default function AdminLoginPage() {
  return (
    <AdminAuthFrame title="Staff sign in" footer={<Link href="/admin/forgot-password" className="font-semibold text-brand hover:underline">Forgot your password?</Link>}>
      <Suspense><AdminLoginForm /></Suspense>
    </AdminAuthFrame>
  );
}

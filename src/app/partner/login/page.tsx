import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminAuthFrame } from "@/components/admin/login";
import { PartnerLoginForm } from "@/components/partner/auth";

export const metadata: Metadata = { title: "Sign in" };

export default function PartnerLoginPage() {
  return (
    <AdminAuthFrame label="Partners" title="Agent & vendor sign in" footer={<div className="flex flex-wrap justify-between gap-2"><Link href="/partner/register" className="font-semibold text-brand hover:underline">Become a partner</Link><Link href="/partner/forgot-password" className="font-semibold text-brand hover:underline">Forgot your password?</Link></div>}>
      <Suspense><PartnerLoginForm /></Suspense>
    </AdminAuthFrame>
  );
}

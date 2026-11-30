import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminAuthFrame } from "@/components/admin/login";
import { PartnerRegisterForm } from "@/components/partner/auth";

export const metadata: Metadata = { title: "Become a partner" };

export default function PartnerRegisterPage() {
  return (
    <AdminAuthFrame wide label="Partners" title="Become a partner" footer={<>Already registered? <Link href="/partner/login" className="font-semibold text-brand hover:underline">Sign in</Link></>}>
      <Suspense><PartnerRegisterForm /></Suspense>
    </AdminAuthFrame>
  );
}

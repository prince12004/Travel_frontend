import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/forms";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Create your account", description: "Create an account.", path: "/register", noindex: true });

export default function Page() {
  return (
    <AuthCard title="Create your account" subtitle="Save trips, track bookings and check out faster." footer={<>Already have an account? <Link href="/login" className="font-semibold text-brand hover:underline">Log in</Link></>}>
      <Suspense><RegisterForm /></Suspense>
    </AuthCard>
  );
}

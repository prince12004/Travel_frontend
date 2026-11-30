import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/forms";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Log in", description: "Log in to your account.", path: "/login", noindex: true });

export default function Page() {
  return (
    <AuthCard title="Log in" subtitle="Welcome back. Log in to manage your trips." footer={<>New here? <Link href="/register" className="font-semibold text-brand hover:underline">Create an account</Link></>}>
      <Suspense><LoginForm /></Suspense>
    </AuthCard>
  );
}

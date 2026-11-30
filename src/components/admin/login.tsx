"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "@travel/validations";
import { Compass, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { ForgotPasswordForm } from "@/components/auth/forms";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/form-fields";
import { adminLogin } from "@/lib/admin-api";

export function AdminAuthFrame({ title, children, footer, label = "Admin", wide }: { title: string; children: ReactNode; footer?: ReactNode; label?: string; wide?: boolean }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-brand-deep p-4">
      <div className={`w-full ${wide ? "max-w-2xl" : "max-w-md"} rounded-lg bg-canvas p-6 shadow-panel sm:p-8`}>
        <div className="mb-6 flex items-center gap-2"><span className="grid size-9 place-items-center rounded-md bg-brand text-on-dark"><Compass className="size-5" /></span><span className="font-display text-xl font-semibold text-brand">{label}</span></div>
        <h1 className="font-display text-3xl font-semibold">{title}</h1>
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-6 border-t border-line pt-4 text-sm">{footer}</div>}
      </div>
    </div>
  );
}

const safeNext = (value: string | null) => (value && value.startsWith("/admin") ? value : "/admin");

export function AdminLoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [failure, setFailure] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  const submit = handleSubmit(async ({ email, password }) => {
    setFailure("");
    try {
      await adminLogin(email, password);
      router.replace(safeNext(params.get("next")));
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Sign-in failed");
    }
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {failure && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm font-medium text-danger">{failure}</p>}
      <TextInput label="Work email" type="email" autoComplete="username" error={errors.email?.message} {...register("email")} />
      <TextInput label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 className="animate-spin" />}Sign in</Button>
    </form>
  );
}

export function AdminForgot() {
  return <ForgotPasswordForm />;
}

export const backToLogin = <Link href="/admin/login" className="font-semibold text-brand hover:underline">Back to sign in</Link>;

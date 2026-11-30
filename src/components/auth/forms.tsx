"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema, loginSchema, otpSchema, registerSchema, resetPasswordSchema } from "@travel/validations";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ComponentProps } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox, TextInput } from "@/components/ui/form-fields";
import { api, errorMessage } from "@/lib/api";
import { useSession } from "@/lib/session";

/** Only same-site paths are allowed as a post-login destination. */
export function safeNext(value: string | null, fallback = "/my-account") {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}

function PasswordInput(props: ComponentProps<typeof TextInput>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <TextInput {...props} type={visible ? "text" : "password"} className="pr-11" />
      <button type="button" onClick={() => setVisible((value) => !value)} aria-label={visible ? "Hide password" : "Show password"} className="absolute right-1 top-[30px] grid size-10 place-items-center text-ink-muted hover:text-brand">
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

/** Shown only when the API returns a development code (never in production). */
function DevNote({ children }: { children: React.ReactNode }) {
  return <p className="rounded-md bg-brand-soft px-3 py-2 text-xs text-brand">{children}</p>;
}

function FormError({ message }: { message: string }) {
  if (!message) return null;
  return <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm font-medium text-danger">{message}</p>;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const setSession = useSession((state) => state.setSession);
  const [failure, setFailure] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  const submit = handleSubmit(async ({ email, password }) => {
    setFailure("");
    try {
      setSession(await api.auth.login(email, password));
      router.replace(safeNext(params.get("next")));
    } catch (error) {
      setFailure(errorMessage(error));
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={failure} />
      <TextInput label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <PasswordInput label="Password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
      <div className="text-right"><Link href="/forgot-password" className="text-sm font-semibold text-brand hover:underline">Forgot password?</Link></div>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 className="animate-spin" />}Log in</Button>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const setSession = useSession((state) => state.setSession);
  const [failure, setFailure] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.input<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });

  const submit = handleSubmit(async ({ name, email, mobile, password }) => {
    setFailure("");
    try {
      setSession(await api.auth.register({ name, email, mobile, password }));
      router.replace(`/verify-otp?channel=mobile&next=${encodeURIComponent(safeNext(params.get("next")))}`);
    } catch (error) {
      setFailure(errorMessage(error));
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={failure} />
      <TextInput label="Full name" autoComplete="name" error={errors.name?.message} {...register("name")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <TextInput label="Mobile number" type="tel" autoComplete="tel" error={errors.mobile?.message} {...register("mobile")} />
      </div>
      <PasswordInput label="Password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number" error={errors.password?.message} {...register("password")} />
      <PasswordInput label="Confirm password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register("confirmPassword")} />
      <Checkbox label={<>I agree to the <Link href="/terms-and-conditions" className="font-semibold text-brand hover:underline">Terms</Link> and <Link href="/privacy-policy" className="font-semibold text-brand hover:underline">Privacy Policy</Link>.</>} error={errors.acceptTerms?.message} {...register("acceptTerms")} />
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 className="animate-spin" />}Create account</Button>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [done, setDone] = useState<{ demoResetPath?: string } | null>(null);
  const [failure, setFailure] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof forgotPasswordSchema>>({ resolver: zodResolver(forgotPasswordSchema) });

  const submit = handleSubmit(async ({ email }) => {
    setFailure("");
    try {
      setDone(await api.auth.forgotPassword(email));
    } catch (error) {
      setFailure(errorMessage(error));
    }
  });

  if (done) {
    return (
      <div role="status" className="space-y-4">
        <p className="flex gap-2 text-sm"><CheckCircle2 className="size-5 shrink-0 text-brand" aria-hidden /> If an account exists for that email, we&apos;ve sent a link to reset your password. It expires in 30 minutes.</p>
        {done.demoResetPath && <DevNote>Development only, standing in for the email: <Link href={done.demoResetPath} className="font-semibold underline">open the reset link</Link>.</DevNote>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={failure} />
      <TextInput label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 className="animate-spin" />}Send reset link</Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [done, setDone] = useState(false);
  const [failure, setFailure] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof resetPasswordSchema>>({ resolver: zodResolver(resetPasswordSchema), values: { token, password: "", confirmPassword: "" } });

  if (!token) return <FormError message="This reset link is missing its token. Request a new link." />;
  if (done) return <p role="status" className="flex gap-2 text-sm"><CheckCircle2 className="size-5 shrink-0 text-brand" aria-hidden /> Password updated. <Link href="/login" className="font-semibold text-brand hover:underline">Log in</Link></p>;

  const submit = handleSubmit(async ({ password }) => {
    setFailure("");
    try {
      await api.auth.resetPassword(token, password);
      setDone(true);
    } catch (error) {
      setFailure(errorMessage(error));
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={failure} />
      <PasswordInput label="New password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number" error={errors.password?.message} {...register("password")} />
      <PasswordInput label="Confirm new password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register("confirmPassword")} />
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 className="animate-spin" />}Update password</Button>
    </form>
  );
}

export function OtpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const channel = params.get("channel") === "email" ? "email" : "mobile";
  const session = useSession((state) => state.session);
  const updateUser = useSession((state) => state.updateUser);
  const [challenge, setChallenge] = useState<{ sentTo: string; demoCode?: string } | null>(null);
  const [failure, setFailure] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof otpSchema>>({ resolver: zodResolver(otpSchema) });

  const send = async () => {
    setFailure("");
    try {
      setChallenge(await api.auth.requestOtp(channel));
      setCooldown(30);
    } catch (error) {
      setFailure(errorMessage(error));
    }
  };

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (!session) return <p className="text-sm">Please <Link href={`/login?next=${encodeURIComponent(`/verify-otp?channel=${channel}`)}`} className="font-semibold text-brand hover:underline">log in</Link> to verify your {channel}.</p>;

  const submit = handleSubmit(async ({ code }) => {
    setFailure("");
    try {
      updateUser(await api.auth.verifyOtp(channel, code));
      router.replace(safeNext(params.get("next")));
    } catch (error) {
      setFailure(errorMessage(error));
    }
  });

  return (
    <div className="space-y-4">
      <FormError message={failure} />
      {!challenge ? (
        <>
          <p className="text-sm">We&apos;ll send a 6-digit code to <strong>{channel === "email" ? session.user.email : session.user.mobile}</strong>.</p>
          <Button size="lg" className="w-full" onClick={send}>Send code</Button>
          <Link href={safeNext(params.get("next"))} className="block text-center text-sm font-semibold text-ink-muted hover:text-brand">Skip for now</Link>
        </>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <p className="text-sm">Enter the code sent to <strong>{challenge.sentTo}</strong>. It expires in 5 minutes.</p>
          {challenge.demoCode && <DevNote>Development only, standing in for SMS and email. Your code is <strong>{challenge.demoCode}</strong>.</DevNote>}
          <TextInput label="Verification code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="text-center text-xl tracking-[0.5em]" error={errors.code?.message} {...register("code")} />
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 className="animate-spin" />}Verify</Button>
          <button type="button" onClick={send} disabled={cooldown > 0} className="w-full text-sm font-semibold text-brand disabled:text-ink-muted">{cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}</button>
        </form>
      )}
    </div>
  );
}

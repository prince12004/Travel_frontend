"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "@travel/validations";
import { Building2, Loader2, Store } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/form-fields";
import { API_URL } from "@/lib/portal-client";
import { partnerLogin, partnerRegister } from "@/lib/partner-api";
import { cn } from "@/lib/utils";

const safeNext = (value: string | null) => (value && /^\/(agent|vendor)(\/|$)/.test(value) ? value : null);

export function PartnerLoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [failure, setFailure] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  const submit = handleSubmit(async ({ email, password }) => {
    setFailure("");
    try {
      const session = await partnerLogin(email, password);
      const home = session.user.role === "vendor" ? "/vendor" : session.user.role === "agent" ? "/agent" : null;
      // Before approval the role isn't set yet; the portal works out the kind and redirects.
      router.replace(safeNext(params.get("next")) ?? home ?? "/agent");
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Sign-in failed");
    }
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {failure && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm font-medium text-danger">{failure}</p>}
      <TextInput label="Email" type="email" autoComplete="username" error={errors.email?.message} {...register("email")} />
      <TextInput label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting && <Loader2 className="animate-spin" />}Sign in</Button>
    </form>
  );
}

const inputClass = "mt-1.5 h-11 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand";

function Input({ label, name, type = "text", required = true, help, ...props }: { label: string; name: string; type?: string; required?: boolean; help?: string; autoComplete?: string; pattern?: string; minLength?: number; maxLength?: number; inputMode?: "numeric" | "text" | "email" | "tel"; placeholder?: string }) {
  return (
    <label className="block text-sm font-medium">
      {label}{!required && <span className="font-normal text-ink-muted"> (optional)</span>}
      <input name={name} type={type} required={required} className={inputClass} {...props} />
      {help && <span className="mt-1 block text-xs font-normal text-ink-muted">{help}</span>}
    </label>
  );
}

/** Agent or vendor sign-up. KYC documents are uploaded inside the portal afterwards. */
export function PartnerRegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [kind, setKind] = useState<"agent" | "vendor">(params.get("kind") === "vendor" ? "vendor" : "agent");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  // Sign-up sits outside the portal shell, so this is a plain fetch rather than a query.
  const [types, setTypes] = useState<{ key: string; name: string }[] | null>(null);
  useEffect(() => {
    if (kind !== "vendor" || types) return;
    fetch(`${API_URL}/api/v1/partners/vendor-types`).then((response) => response.json()).then(setTypes).catch(() => setFailure("Couldn't load the list of vendor types. Refresh to try again."));
  }, [kind, types]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    if (data.password !== data.confirmPassword) return setFailure("Passwords don't match.");
    setBusy(true);
    setFailure("");
    try {
      await partnerRegister({ kind, name: data.name, email: data.email, mobile: data.mobile, password: data.password, confirmPassword: data.confirmPassword, acceptTerms: data.acceptTerms === "on", businessName: data.businessName, address: data.address, pan: data.pan, gstin: data.gstin || undefined, vendorType: kind === "vendor" ? data.vendorType : undefined });
      router.replace(`/${kind}/kyc`);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Sign-up failed");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {failure && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm font-medium text-danger">{failure}</p>}
      <fieldset>
        <legend className="text-sm font-medium">I want to</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {([["agent", Store, "Sell trips as a travel agent", "Book packages and stays for your customers, earn commission and add your own margin."], ["vendor", Building2, "List my property or service", "Hotels, villas, resorts and travel suppliers: manage rates, availability and reservations."]] as const).map(([value, Icon, title, text]) => (
            <label key={value} className={cn("flex cursor-pointer gap-3 rounded-md border-2 p-4 text-sm", kind === value ? "border-brand bg-brand-soft/40" : "border-line")}>
              <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} className="mt-1 size-4 accent-[var(--brand)]" />
              <span><span className="flex items-center gap-2 font-semibold"><Icon className="size-4 text-brand" aria-hidden />{title}</span><span className="mt-1 block text-ink-muted">{text}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label={kind === "agent" ? "Agency name" : "Business name"} name="businessName" minLength={2} maxLength={120} autoComplete="organization" />
        {kind === "vendor" && (
          <label className="block text-sm font-medium">What you offer
            <select name="vendorType" required className={inputClass} defaultValue="">
              <option value="" disabled>{types ? "Choose…" : "Loading…"}</option>
              {types?.map((type) => <option key={type.key} value={type.key}>{type.name}</option>)}
            </select>
          </label>
        )}
        <Input label="Your full name" name="name" minLength={2} maxLength={80} autoComplete="name" />
        <Input label="Business address" name="address" minLength={2} maxLength={300} autoComplete="street-address" />
        <Input label="Email" name="email" type="email" autoComplete="email" />
        <Input label="Mobile number" name="mobile" type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel-national" help="10 digits, without +91" />
        <Input label="PAN" name="pan" pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" maxLength={10} placeholder="ABCDE1234F" help="Business or proprietor PAN" />
        <Input label="GSTIN" name="gstin" required={false} maxLength={15} placeholder="27ABCDE1234F1Z5" />
        <Input label="Password" name="password" type="password" minLength={8} autoComplete="new-password" help="At least 8 characters, with a letter and a number" />
        <Input label="Confirm password" name="confirmPassword" type="password" minLength={8} autoComplete="new-password" />
      </div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="acceptTerms" required className="mt-0.5 size-4 accent-[var(--brand)]" /> <span>I agree to the <Link href="/terms-and-conditions" target="_blank" className="font-semibold text-brand hover:underline">partner terms</Link> and confirm the details are correct.</span></label>
      <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Create partner account</Button>
      <p className="text-xs text-ink-muted">Next you&apos;ll upload KYC documents. Our team verifies them before you can {kind === "agent" ? "book" : "go live"}.</p>
    </form>
  );
}

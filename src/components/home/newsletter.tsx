"use client";

import { newsletterSchema } from "@travel/validations";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { api, errorMessage } from "@/lib/api";

export function Newsletter({ title, subtitle, image }: { title: string; subtitle: string; image: string | null }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = newsletterSchema.safeParse({ email });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError("");
    setState("sending");
    try {
      await api.newsletter.subscribe(parsed.data.email);
      setState("done");
    } catch (failure) {
      setError(errorMessage(failure));
      setState("idle");
    }
  };

  return (
    <section id="newsletter" className="relative overflow-hidden bg-brand-deep">
      {image && <><Image src={image} alt="" fill sizes="100vw" className="object-cover" /><div className="absolute inset-0 bg-brand-deep/70" /></>}
      <div className="container-page relative py-16 md:py-20">
        <Reveal className="mx-auto max-w-2xl text-center text-on-dark">
          {title && <h2 className="font-display text-3xl font-semibold leading-tight md:text-[2.5rem]">{title}</h2>}
          {subtitle && <p className="mt-3 text-base text-on-dark/90">{subtitle}</p>}
          {state === "done" ? (
            <p role="status" className="mt-7 inline-flex items-center gap-2 rounded-md bg-canvas px-5 py-3 text-sm font-semibold text-brand"><CheckCircle2 className="size-5" aria-hidden /> Thanks! You&apos;re subscribed.</p>
          ) : (
            <form onSubmit={submit} noValidate className="mx-auto mt-7 max-w-xl">
              <div className="flex flex-col gap-2 rounded-lg bg-canvas p-2 sm:flex-row">
                <label className="flex min-w-0 flex-1 items-center gap-2 px-3 text-ink">
                  <Mail className="size-4 shrink-0 text-ink-muted" aria-hidden />
                  <span className="sr-only">Email address</span>
                  <input type="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} placeholder="Enter your email address" autoComplete="email" aria-invalid={!!error} className="h-11 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-ink-muted sm:text-sm" />
                </label>
                <Button type="submit" className="shrink-0" disabled={state === "sending"}>{state === "sending" && <Loader2 className="animate-spin" />}Subscribe</Button>
              </div>
              {error && <p role="alert" className="mt-2 text-left text-sm font-semibold text-on-dark">{error}</p>}
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}

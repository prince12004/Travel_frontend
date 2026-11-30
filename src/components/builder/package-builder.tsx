"use client";

import { ArrowLeft, ArrowRight, Check, Download, RotateCcw, Save, Send, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useExperience } from "@/components/layout/experience-provider";
import { LeadForm } from "@/components/site/lead-form";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/lib/hooks";
import { errorMessage } from "@/lib/api";
import { useBuilder } from "@/lib/stores";
import { cn } from "@/lib/utils";
import { PriceSummary } from "./price-summary";
import { DestinationStep, DetailsStep, ServicesStep, StayStep, VehicleStep } from "./steps";
import { builderSteps, type BuilderCatalog } from "./types";
import { useQuote } from "./use-quote";

export function PackageBuilder({ catalog }: { catalog: BuilderCatalog }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const { notify } = useExperience();
  const { draft, step, saved, update, setStep, save, load, remove, reset } = useBuilder();
  const { data: quote } = useQuote(draft);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (index: number) => {
    const next: Record<string, string> = {};
    if (index === 0 && draft.destinations.length === 0) next.step = "Choose at least one destination.";
    if (index === 1 && draft.stays.length === 0) next.step = "Add at least one stay.";
    if (index === 3) {
      if (!draft.startDate) next.startDate = "Choose a start date";
      if (!draft.endDate || (draft.startDate && draft.endDate <= draft.startDate)) next.endDate = "End date must be after the start date";
      if (draft.pickup.trim().length < 3) next.pickup = "Enter a pickup location";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goTo = (target: number) => {
    if (target > step) {
      for (let index = step; index < target; index += 1) if (!validate(index)) return setStep(index);
    }
    setErrors({});
    setStep(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!hydrated) return <div className="h-96 animate-pulse rounded-lg bg-surface" aria-label="Loading builder" />;

  const ready = draft.stays.length > 0 && !!draft.startDate && !!draft.endDate && draft.pickup.trim().length >= 3;
  const summary = [
    `Destinations: ${draft.destinations.join(", ")}`,
    `Dates: ${draft.startDate ?? "?"} to ${draft.endDate ?? "?"}`,
    `Travellers: ${draft.adults} adults, ${draft.children} children`,
    quote ? `Estimated total: ₹${quote.breakdown.total.toLocaleString("en-IN")}` : "",
  ].filter(Boolean).join(" | ");

  return (
    <div>
      <ol className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" aria-label="Builder steps">
        {builderSteps.map((label, index) => (
          <li key={label} className="shrink-0">
            <button type="button" onClick={() => goTo(index)} aria-current={step === index ? "step" : undefined} className={cn("flex h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold transition-colors", step === index ? "bg-brand text-on-dark" : index < step ? "bg-brand-soft text-brand" : "text-ink-muted hover:bg-surface")}>
              <span className={cn("grid size-6 place-items-center rounded-full text-xs", step === index ? "bg-accent text-accent-ink" : "border border-current")}>{index < step ? <Check className="size-3.5" /> : index + 1}</span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <h2 className="font-display text-3xl font-semibold">{["Where do you want to go?", "Choose where to stay", "Add a vehicle", "Travel details", "Additional services", "Your price", "Save, share or book"][step]}</h2>
          <div className="mt-5">
            {step === 0 && <DestinationStep draft={draft} update={update} catalog={catalog} />}
            {step === 1 && <StayStep draft={draft} update={update} catalog={catalog} />}
            {step === 2 && <VehicleStep draft={draft} update={update} catalog={catalog} />}
            {step === 3 && <DetailsStep draft={draft} update={update} errors={errors} />}
            {step === 4 && <ServicesStep draft={draft} update={update} catalog={catalog} />}
            {step === 5 && <div className="lg:hidden"><PriceSummary draft={draft} detailed /></div>}
            {step === 5 && <p className="hidden text-ink-muted lg:block">Here&apos;s the full breakdown. Go back to any step to change something; the price updates instantly.</p>}
            {step === 6 && (
              <div className="space-y-6">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Button variant="outline" size="lg" onClick={() => save().then(() => notify("Package saved. Find it again here or under My Account → Favourites."), (failure) => notify(errorMessage(failure)))}><Save /> Save package</Button>
                  <Button variant="outline" size="lg" asChild><Link href="/custom-holiday-package/quote"><Download /> Download quote</Link></Button>
                  <Button size="lg" className="sm:col-span-2" disabled={!ready} onClick={() => { void save().catch(() => undefined); router.push("/booking/custom-package"); }}><ShoppingBag /> Book now</Button>
                </div>
                {!ready && <p className="text-sm text-danger">Add a stay, your travel dates and a pickup location before booking.</p>}
                <div className="rounded-lg border border-line p-5">
                  <h3 className="flex items-center gap-2 text-lg font-bold"><Send className="size-5 text-brand" aria-hidden /> Send this package as an enquiry</h3>
                  <p className="mb-4 mt-1 text-sm text-ink-muted">A consultant will review it, suggest improvements and confirm availability.</p>
                  <LeadForm type="custom-package" source="custom-package-builder" topic="Custom package" schema="customPackage" defaults={{ message: summary }} fields={[{ name: "name", label: "Full name", autoComplete: "name" }, { name: "mobile", label: "Mobile number", type: "tel", autoComplete: "tel" }, { name: "email", label: "Email", type: "email", autoComplete: "email", full: true }, { name: "message", label: "Package summary and notes", type: "textarea", full: true }]} />
                </div>
              </div>
            )}
          </div>
          {errors.step && <p role="alert" className="mt-4 text-sm font-medium text-danger">{errors.step}</p>}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <Button variant="ghost" onClick={() => goTo(step - 1)} disabled={step === 0}><ArrowLeft /> Back</Button>
            <Button variant="ghost" size="sm" onClick={() => { reset(); setErrors({}); }}><RotateCcw /> Start over</Button>
            {step < builderSteps.length - 1 && <Button onClick={() => goTo(step + 1)}>Continue <ArrowRight /></Button>}
          </div>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className={cn(step === 5 && "hidden lg:block")}><PriceSummary draft={draft} detailed={step >= 5} /></div>
          {saved.length > 0 && (
            <div className="rounded-lg border border-line p-4">
              <h3 className="text-sm font-bold">Saved packages</h3>
              <ul className="mt-2 space-y-1">
                {saved.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 text-sm">
                    <button type="button" onClick={() => load(item.id)} className={cn("min-w-0 truncate text-left hover:text-brand", item.id === draft.id && "font-semibold text-brand")}>{item.destinations.join(", ") || "Untitled"}{item.startDate ? ` · ${item.startDate}` : ""}</button>
                    <button type="button" onClick={() => remove(item.id).catch((failure) => notify(errorMessage(failure)))} className="text-xs text-ink-muted hover:text-danger">Remove</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

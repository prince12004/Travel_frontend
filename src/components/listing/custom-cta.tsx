import { ArrowRight, Wand2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function CustomPackageCta() {
  return (
    <div className="flex flex-col gap-5 rounded-lg bg-brand-deep p-6 text-on-dark md:flex-row md:items-center md:justify-between md:p-8">
      <div className="flex gap-4">
        <Wand2 className="size-8 shrink-0 text-accent" strokeWidth={1.5} aria-hidden />
        <div>
          <h2 className="font-display text-2xl font-semibold">Can&apos;t find the right package?</h2>
          <p className="mt-1 text-sm text-on-dark-muted">Pick your own stays, vehicle and add-ons and see the price as you go.</p>
        </div>
      </div>
      <Button asChild className="shrink-0"><Link href="/custom-holiday-package">Make your own package <ArrowRight /></Link></Button>
    </div>
  );
}

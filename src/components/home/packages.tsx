"use client";

import type { HolidayPackage } from "@travel/types";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useExperience } from "@/components/layout/experience-provider";
import { PackageCard } from "@/components/site/package-card";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

const INITIAL_COUNT = 6;

const ALL = "All Packages";

/** Featured packages with a chip per main package category (Admin → Categories) that has any of them. */
export function Packages({ packages, filters, heading }: { packages: HolidayPackage[]; filters: { slug: string; name: string }[]; heading?: { title: string; description: string } }) {
  const chips = [{ slug: ALL, name: ALL }, ...filters.filter((filter) => packages.some((item) => item.categorySlugs.includes(filter.slug)))];
  const { packageFilter, setPackageFilter } = useExperience();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [packageFilter]);

  const filtered = packageFilter === ALL ? packages : packages.filter((item) => item.categorySlugs.includes(packageFilter));
  const visible = expanded ? filtered : filtered.slice(0, INITIAL_COUNT);

  return (
    <section id="packages" className="bg-surface py-16 md:py-24">
      <div className="container-page">
        <Reveal><SectionHeading title={heading?.title ?? ""} description={heading?.description || undefined} className="md:mb-6" action={<Link href="/holidays" className="text-sm font-semibold text-brand hover:underline">Browse all holidays →</Link>} /></Reveal>
        {chips.length > 1 && <div role="group" aria-label="Filter packages" className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
          {chips.map((chip) => (
            <button
              key={chip.slug}
              type="button"
              aria-pressed={packageFilter === chip.slug}
              onClick={() => setPackageFilter(chip.slug)}
              className={cn("h-10 shrink-0 rounded-md border px-4 text-sm font-semibold transition-colors", packageFilter === chip.slug ? "border-brand bg-brand text-on-dark" : "border-line bg-canvas text-ink hover:border-brand hover:text-brand")}
            >
              {chip.name}
            </button>
          ))}
        </div>}
        <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((item) => <PackageCard key={item.id} item={item} />)}
          </AnimatePresence>
        </motion.div>
        {filtered.length > INITIAL_COUNT && (
          <div className="mt-8 text-center">
            <Button variant="outline" onClick={() => setExpanded((value) => !value)}>
              {expanded ? "Show fewer packages" : `Show all ${filtered.length} packages`}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

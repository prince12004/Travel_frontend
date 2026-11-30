"use client";

import { ArrowRight, CalendarDays } from "lucide-react";
import type { IndiaHighlight } from "@travel/types";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn, formatInr } from "@/lib/utils";

const spans = ["lg:col-span-2", "", "", "", "", "lg:col-span-2"];

export function DomesticHolidays({ highlights, heading }: { highlights: IndiaHighlight[]; heading?: { title: string; description: string } }) {
  return (
    <section id="domestic" className="bg-surface py-16 md:py-24">
      <div className="container-page">
        <Reveal>
          <SectionHeading title={heading?.title ?? ""} description={heading?.description || undefined} />
        </Reveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((place, index) => (
            <Reveal key={place.name} delay={index * 0.04} className={spans[index]}>
              <Link href={`/domestic-holidays/${place.slug}`} className="group flex h-full w-full flex-col overflow-hidden rounded-lg bg-canvas text-left shadow-card">
                <span className="relative block h-56 w-full overflow-hidden bg-surface lg:h-60">
                  <Image src={place.image} alt="" fill sizes={spans[index] ? "(max-width: 640px) 100vw, 640px" : "(max-width: 640px) 100vw, 320px"} className="object-cover transition-transform duration-700 group-hover:scale-105" />
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="font-display text-2xl font-semibold text-ink">{place.name}</span>
                  <span className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-muted">{place.description}</span>
                  <span className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-1.5 text-ink-muted"><CalendarDays className="size-3.5" aria-hidden /> {place.bestTime}</span>
                    <span className={cn("flex items-center gap-1 font-bold text-brand")}>From {formatInr(place.startingPrice)} <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden /></span>
                  </span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

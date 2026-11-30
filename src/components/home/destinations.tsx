"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn, formatInr } from "@/lib/utils";
import type { Destination } from "@travel/types";

const MotionLink = motion.create(Link);

function DestinationCard({ destination }: { destination: Destination }) {
  return (
    <MotionLink
      href={`/destinations/${destination.slug}`}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      aria-label={`Explore ${destination.name} holidays${destination.startingPrice > 0 ? `, from ${formatInr(destination.startingPrice)}` : ""}`}
      className="group relative aspect-[3/4] w-[62vw] max-w-[260px] shrink-0 snap-start overflow-hidden rounded-lg bg-surface text-left shadow-card sm:w-[240px] lg:w-auto lg:max-w-none"
    >
      <Image src={destination.image} alt="" fill sizes="(max-width: 1024px) 260px, 25vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
      <span className="absolute inset-0 bg-gradient-to-t from-brand-deep from-5% via-brand-deep/55 via-35% to-transparent to-65%" />
      <span className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-canvas text-brand opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"><ArrowUpRight className="size-4" /></span>
      <span className="absolute inset-x-0 bottom-0 p-4 text-on-dark">
        <span className="block font-display text-2xl font-semibold leading-tight">{destination.name}</span>
        <span className="mt-0.5 block text-sm text-on-dark/85">{destination.tagline}</span>
        {destination.startingPrice > 0 && <span className="mt-2 block text-sm">From <strong className="font-bold tabular-nums">{formatInr(destination.startingPrice)}</strong></span>}
      </span>
    </MotionLink>
  );
}

export function Destinations({ international, domestic, heading }: { international: Destination[]; domestic: Destination[]; heading?: { title: string; description: string } }) {
  const regions = [
    { id: "International", list: international, grid: "lg:grid-cols-5" },
    { id: "Domestic", list: domestic, grid: "lg:grid-cols-4" },
  ] as const;
  const [regionId, setRegionId] = useState<(typeof regions)[number]["id"]>("International");
  const region = regions.find((item) => item.id === regionId)!;

  return (
    <section id="destinations" className="py-16 md:py-24">
      <div className="container-page">
        <Reveal>
          <SectionHeading
            title={heading?.title ?? ""} description={heading?.description || undefined}
            action={
              <div role="tablist" aria-label="Destination region" className="inline-flex rounded-md border border-line p-1">
                {regions.map((item) => (
                  <button key={item.id} role="tab" type="button" aria-selected={regionId === item.id} onClick={() => setRegionId(item.id)} className={cn("h-10 rounded-sm px-5 text-sm font-semibold transition-colors", regionId === item.id ? "bg-brand text-on-dark" : "text-ink hover:bg-brand-soft")}>
                    {item.id}
                  </button>
                ))}
              </div>
            }
          />
        </Reveal>
        <AnimatePresence mode="wait">
          <motion.div
            key={regionId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className={cn("no-scrollbar rail-bleed flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 lg:mx-0 lg:grid lg:overflow-visible lg:px-0 lg:pb-0", region.grid)}
          >
            {region.list.map((destination) => (
              <DestinationCard key={destination.slug} destination={destination} />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

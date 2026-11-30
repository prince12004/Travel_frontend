"use client";

import { ArrowRight } from "lucide-react";
import type { EditorialCollection } from "@travel/types";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn, formatInr } from "@/lib/utils";

/** Editorial mosaic: the first collection anchors the grid, the rest step down in size. */
const layout = [
  "md:col-span-3 md:row-span-2 aspect-[4/3] md:aspect-auto",
  "md:col-span-3 aspect-[16/9]",
  "md:col-span-3 aspect-[16/9]",
  "md:col-span-2 aspect-[16/10] md:aspect-[4/3]",
  "md:col-span-4 aspect-[16/10] md:aspect-auto",
];

export function InternationalHolidays({ collections, heading }: { collections: EditorialCollection[]; heading?: { title: string; description: string } }) {
  return (
    <section id="international" className="py-16 md:py-24">
      <div className="container-page">
        <Reveal>
          <SectionHeading title={heading?.title ?? ""} description={heading?.description || undefined} />
        </Reveal>
        <div className="grid gap-4 md:grid-cols-6">
          {collections.map((collection, index) => (
            <Reveal key={collection.title} delay={index * 0.05} className={cn("relative", layout[index])}>
              <Link href={collection.href} className="group absolute inset-0 overflow-hidden rounded-lg bg-surface text-left">
                <Image src={collection.image} alt="" fill sizes={index === 0 ? "(max-width: 768px) 100vw, 640px" : "(max-width: 768px) 100vw, 800px"} className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                <span className="absolute inset-0 bg-gradient-to-t from-brand-deep from-5% via-brand-deep/60 via-45% to-transparent to-80%" />
                <span className="absolute inset-x-0 bottom-0 p-5 text-on-dark md:p-6">
                  <span className="block text-xs font-semibold text-on-dark/85">{collection.places}</span>
                  <span className={cn("mt-1 block font-display font-semibold leading-tight", index === 0 ? "text-3xl md:text-4xl" : "text-2xl")}>{collection.title}</span>
                  <span className={cn("mt-1.5 max-w-lg text-sm leading-relaxed text-on-dark/90", index === 0 ? "block" : index === 3 ? "hidden" : "block md:hidden lg:block")}>{collection.description}</span>
                  <span className="mt-3 flex items-center gap-2 text-sm font-semibold">
                    From {formatInr(collection.startingPrice)}
                    <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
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

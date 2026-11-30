"use client";

import type { Offer } from "@travel/types";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { Reveal } from "@/components/ui/reveal";
import { ScrollRail } from "@/components/ui/scroll-rail";
import { SectionHeading } from "@/components/ui/section-heading";

export function Offers({ offers, heading }: { offers: Offer[]; heading?: { title: string; description: string } }) {
  return (
    <section id="offers" className="bg-surface py-16 md:py-24">
      <div className="container-page">
        <Reveal>
          <ScrollRail
            label="travel offers"
            heading={(controls) => <SectionHeading title={heading?.title ?? ""} description={heading?.description || undefined} action={<div className="hidden md:block">{controls}</div>} />}
          >
            {offers.map((offer) => (
              <article key={offer.id} className="group flex w-[82vw] max-w-[340px] shrink-0 snap-start flex-col overflow-hidden rounded-lg bg-canvas shadow-card sm:w-[340px] xl:w-[364px] xl:max-w-[364px]">
                <div className="relative aspect-[16/10] overflow-hidden bg-surface">
                  <Image src={offer.image} alt="" fill sizes="(max-width: 640px) 82vw, 364px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  <span className="absolute left-3 top-3 rounded-sm bg-canvas px-2 py-1 text-xs font-bold text-brand">{offer.badge}</span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-bold text-ink">{offer.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{offer.description}</p>
                  <div className="mt-5 flex items-end justify-between gap-3">
                    <Price amount={offer.startingPrice} unit={offer.priceUnit} />
                    <Button variant="subtle" size="sm" asChild>
                      <Link href={offer.href} aria-label={`Explore ${offer.title}`}>Explore Now <ArrowRight /></Link>
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </ScrollRail>
        </Reveal>
      </div>
    </section>
  );
}

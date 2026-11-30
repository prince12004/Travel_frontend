"use client";

import { MapPin, Star } from "lucide-react";
import type { Testimonial } from "@travel/types";
import Image from "next/image";
import { Reveal } from "@/components/ui/reveal";
import { ScrollRail } from "@/components/ui/scroll-rail";
import { SectionHeading } from "@/components/ui/section-heading";

export function Testimonials({ testimonials, heading }: { testimonials: Testimonial[]; heading?: { title: string; description: string } }) {
  return (
    <section id="testimonials" className="bg-surface py-16 md:py-24">
      <div className="container-page">
        <Reveal>
          <ScrollRail
            label="traveller reviews"
            heading={(controls) => <SectionHeading title={heading?.title ?? ""} description={heading?.description || undefined} action={<div className="hidden md:block">{controls}</div>} />}
          >
            {testimonials.map((testimonial) => (
              <figure key={testimonial.id} className="flex w-[82vw] max-w-[380px] shrink-0 snap-start flex-col rounded-lg bg-canvas p-6 shadow-card sm:w-[380px]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex gap-0.5" role="img" aria-label={`Rated ${testimonial.rating} out of 5`}>
                    {Array.from({ length: 5 }, (_, index) => <Star key={index} className={index < testimonial.rating ? "size-4 fill-star text-star" : "size-4 text-line"} aria-hidden />)}
                  </div>
                  <span className="flex items-center gap-1 text-xs font-semibold text-brand"><MapPin className="size-3" aria-hidden /> {testimonial.destination}</span>
                </div>
                <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-ink">{testimonial.review}</blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                  <Image src={testimonial.image} alt="" width={44} height={44} className="size-11 rounded-full object-cover" />
                  <span>
                    <span className="block text-sm font-bold text-ink">{testimonial.name}</span>
                    <span className="block text-xs text-ink-muted">{testimonial.city}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </ScrollRail>
        </Reveal>
      </div>
    </section>
  );
}

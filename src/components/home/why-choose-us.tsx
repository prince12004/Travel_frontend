import type { IconItem } from "@travel/api-client";
import Image from "next/image";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { iconFor } from "./section-icons";

/** Reasons to book, with an optional photo, from Admin → Homepage → Why choose us. */
export function WhyChooseUs({ items, image, heading }: { items: IconItem[]; image: string | null; heading?: { title: string; description: string } }) {
  if (!items.length) return null;
  return (
    <section id="why-us" className="bg-brand-deep py-16 md:py-24">
      <div className="container-page grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <Reveal>
          <SectionHeading tone="dark" title={heading?.title ?? ""} description={heading?.description || undefined} />
          {image && (
            <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-brand">
              <Image src={image} alt="" fill sizes="(max-width: 1024px) 100vw, 480px" className="object-cover" />
            </div>
          )}
        </Reveal>
        <ul className="grid self-center sm:grid-cols-2">
          {items.map((reason, index) => { const Icon = iconFor(reason.icon); return (
            <li key={`${reason.title}-${index}`} className="border-t border-line-dark py-6 sm:pr-8">
              <Reveal delay={index * 0.04}>
                <Icon className="size-7 text-accent" strokeWidth={1.5} aria-hidden />
                <h3 className="mt-3 text-lg font-bold text-on-dark">{reason.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-on-dark-muted">{reason.description}</p>
              </Reveal>
            </li>
          ); })}
        </ul>
      </div>
    </section>
  );
}

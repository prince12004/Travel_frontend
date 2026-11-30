"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { BookingPanel, type SearchCatalog } from "@/components/search/booking-panel";

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.22, 0.8, 0.3, 1] as const },
});

/**
 * Heading, text and photo come from Admin → Banners (home.hero). Without an
 * active banner the hero shows the company name over the brand colour.
 */
export function Hero({ catalog, content, siteName }: { catalog: SearchCatalog; content: { heading: string; subtitle: string; image: string } | null; siteName: string }) {
  return (
    <section className="relative">
      <div className="absolute inset-0 overflow-hidden bg-brand-deep">
        {content?.image && <Image src={content.image} alt="" fill priority sizes="100vw" className="object-cover object-[center_62%]" />}
        <div className="absolute inset-0 bg-gradient-to-b from-brand-deep/85 via-brand-deep/55 to-brand-deep/25" />
      </div>
      <div className="container-page relative pb-10 pt-12 md:pb-14 md:pt-20 lg:pt-24">
        <div className="max-w-3xl text-on-dark">
          <motion.h1 {...rise(0.05)} className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-5xl lg:text-[4.25rem]">
            {content?.heading || siteName}
          </motion.h1>
          {content?.subtitle && (
            <motion.p {...rise(0.18)} className="mt-5 max-w-2xl text-base leading-relaxed text-on-dark/90 md:text-lg">
              {content.subtitle}
            </motion.p>
          )}
        </div>
        <motion.div {...rise(0.3)} className="mt-9 md:mt-14">
          <BookingPanel catalog={catalog} />
        </motion.div>
      </div>
    </section>
  );
}

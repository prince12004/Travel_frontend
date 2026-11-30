"use client";

import type { HolidayPackage } from "@travel/types";
import { motion } from "framer-motion";
import { Check, Clock, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { FavouriteButton } from "./favourite-button";
import { Rating } from "./rating";

export function PackageCard({ item, layout = true }: { item: HolidayPackage; layout?: boolean }) {
  const href = `/packages/${item.slug}`;
  return (
    <motion.article
      layout={layout}
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.25 }}
      className="group relative flex flex-col overflow-hidden rounded-lg bg-canvas shadow-card"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-surface">
        <Image src={item.image} alt="" fill sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 460px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
        <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-sm bg-canvas px-2 py-1 text-xs font-bold text-brand"><Clock className="size-3" aria-hidden /> {item.nights}N / {item.days}D</span>
        <FavouriteButton className="absolute right-3 top-3 z-10" item={{ kind: "package", slug: item.slug, title: item.title, image: item.image, href }} />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-xs font-semibold text-brand"><MapPin className="size-3" aria-hidden /> {item.destination}</span>
          {item.rating && <Rating value={item.rating} className="text-xs" />}
        </div>
        <h3 className="mt-1.5 text-lg font-bold leading-snug text-ink">
          <Link href={href} className="after:absolute after:inset-0 after:content-['']">{item.title}</Link>
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.description}</p>
        <ul className="mb-5 mt-3 flex flex-1 flex-wrap content-start gap-x-3 gap-y-1">
          {item.highlights.map((highlight) => <li key={highlight} className="flex items-center gap-1 text-xs font-medium text-ink"><Check className="size-3 text-brand" aria-hidden />{highlight}</li>)}
        </ul>
        <div className="flex items-end justify-between gap-3 border-t border-line pt-4">
          <Price amount={item.startingPrice} unit="per person" />
          <Button variant="outline" size="sm" asChild className="relative z-10"><Link href={href} aria-label={`View details of ${item.title}`}>View Details</Link></Button>
        </div>
      </div>
    </motion.article>
  );
}

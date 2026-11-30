import type { Destination } from "@travel/types";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { cn, formatInr } from "@/lib/utils";

export function DestinationTile({ destination, href = `/destinations/${destination.slug}`, className }: { destination: Destination; href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("group relative block aspect-[3/4] overflow-hidden rounded-lg bg-surface shadow-card transition-transform duration-200 hover:-translate-y-1", className)}>
      <Image src={destination.image} alt="" fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
      <span className="absolute inset-0 bg-gradient-to-t from-brand-deep from-5% via-brand-deep/55 via-35% to-transparent to-65%" />
      <span className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-canvas text-brand opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"><ArrowUpRight className="size-4" /></span>
      <span className="absolute inset-x-0 bottom-0 p-4 text-on-dark">
        <span className="block font-display text-2xl font-semibold leading-tight">{destination.name}</span>
        <span className="mt-0.5 block text-sm text-on-dark/85">{destination.tagline}</span>
        {destination.startingPrice > 0 && <span className="mt-2 block text-sm">From <strong className="font-bold tabular-nums">{formatInr(destination.startingPrice)}</strong></span>}
      </span>
    </Link>
  );
}

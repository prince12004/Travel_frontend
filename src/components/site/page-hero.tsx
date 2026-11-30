import Image from "next/image";
import type { ReactNode } from "react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";

interface PageHeroProps {
  title: string;
  subtitle?: ReactNode;
  /** A record's own photo (blog cover, destination); wins over the placement. */
  image?: string | null;
  /** Banner placement (Admin → Banners) that supplies the photo, e.g. "page.offers". */
  placement?: string;
  crumbs: Crumb[];
  eyebrow?: ReactNode;
  children?: ReactNode;
  compact?: boolean;
}

/**
 * Inner-page banner, using the homepage hero's overlay and type. With an
 * active banner for its placement the hero shows that photo behind the page's
 * own heading; otherwise a plain heading.
 */
export async function PageHero({ title, subtitle, image: own, placement, crumbs, eyebrow, children, compact }: PageHeroProps) {
  const image = own || (placement ? (await api.cms.banner(placement).catch(() => null))?.image : undefined);
  if (!image) {
    return (
      <section className="border-b border-line bg-surface">
        <div className="container-page py-10 md:py-14">
          <Breadcrumbs items={crumbs} />
          {eyebrow && <div className="mt-5">{eyebrow}</div>}
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight text-balance md:text-5xl">{title}</h1>
          {subtitle && <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted md:text-lg">{subtitle}</p>}
          {children}
        </div>
      </section>
    );
  }
  return (
    <section className="relative isolate overflow-hidden bg-brand-deep">
      <Image src={image} alt="" fill priority sizes="100vw" className="-z-10 object-cover" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-deep/80 via-brand-deep/55 to-brand-deep/70" />
      <div className={cn("container-page text-on-dark", compact ? "py-12 md:py-16" : "py-14 md:py-24")}>
        <Breadcrumbs items={crumbs} tone="dark" />
        {eyebrow && <div className="mt-5">{eyebrow}</div>}
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-[1.1] tracking-tight text-balance md:text-[3.25rem]">{title}</h1>
        {subtitle && <p className="mt-4 max-w-2xl text-base leading-relaxed text-on-dark/90 md:text-lg">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}

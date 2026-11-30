import { Compass } from "lucide-react";
import Link from "next/link";
import type { SiteSettings } from "@travel/types";
import { cn } from "@/lib/utils";

/** Placeholder mark: swap for the client's logo once it's supplied. */
export function Logo({ site, tone = "light", className }: { site: Pick<SiteSettings, "name" | "suffix">; tone?: "light" | "dark"; className?: string }) {
  return (
    <Link href="/" aria-label={`${site.name} ${site.suffix} home`} className={cn("flex shrink-0 items-center gap-2", className)}>
      <span className={cn("grid size-9 place-items-center rounded-md", tone === "dark" ? "bg-accent text-accent-ink" : "bg-brand text-on-dark")}>
        <Compass className="size-5" aria-hidden />
      </span>
      <span className="leading-none">
        <span className={cn("block font-display text-xl font-semibold tracking-tight", tone === "dark" ? "text-on-dark" : "text-brand")}>{site.name}</span>
        <span className={cn("mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.2em]", tone === "dark" ? "text-on-dark-muted" : "text-ink-muted")}>{site.suffix}</span>
      </span>
    </Link>
  );
}

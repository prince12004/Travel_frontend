import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  description?: string;
  action?: ReactNode;
  tone?: "light" | "dark";
  className?: string;
}

/** Section titles on content-managed sections come from Admin; with no title and no action, nothing is drawn. */
export function SectionHeading({ title, description, action, tone = "light", className }: SectionHeadingProps) {
  if (!title && !description && !action) return null;
  return (
    <div className={cn("mb-8 flex flex-col gap-4 md:mb-10 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-2xl">
        {title && <h2 className={cn("font-display text-3xl font-semibold leading-tight tracking-tight text-balance md:text-[2.5rem]", tone === "dark" ? "text-on-dark" : "text-ink")}>{title}</h2>}
        {description && <p className={cn("mt-3 text-base leading-relaxed", tone === "dark" ? "text-on-dark-muted" : "text-ink-muted")}>{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

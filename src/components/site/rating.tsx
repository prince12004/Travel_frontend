import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Rating({ value, count, className, tone = "light" }: { value: number; count?: number; className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm font-semibold", tone === "dark" ? "text-on-dark" : "text-ink", className)}>
      <Star className="size-3.5 fill-star text-star" aria-hidden />
      <span>{value.toFixed(1)}</span>
      {count !== undefined && <span className={cn("font-normal", tone === "dark" ? "text-on-dark/80" : "text-ink-muted")}>({count.toLocaleString("en-IN")} reviews)</span>}
    </span>
  );
}

export function Stars({ count, className }: { count: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} role="img" aria-label={`${count}-star`}>
      {Array.from({ length: count }, (_, index) => <Star key={index} className="size-3.5 fill-star text-star" aria-hidden />)}
    </span>
  );
}

import { formatInr, cn } from "@/lib/utils";

export function Price({ amount, unit, tone = "light", className }: { amount: number; unit?: string; tone?: "light" | "dark"; className?: string }) {
  return (
    <div className={className}>
      <div className={cn("text-xs", tone === "dark" ? "text-on-dark/80" : "text-ink-muted")}>Starting from</div>
      <div className={cn("text-xl font-bold tabular-nums", tone === "dark" ? "text-on-dark" : "text-ink")}>
        {formatInr(amount)}
        {unit && <span className={cn("ml-1 text-xs font-normal", tone === "dark" ? "text-on-dark/80" : "text-ink-muted")}>{unit}</span>}
      </div>
    </div>
  );
}

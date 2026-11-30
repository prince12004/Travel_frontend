import type { BookingStatus } from "@travel/types";
import { cn } from "@/lib/utils";

const tone: Record<BookingStatus, string> = {
  Draft: "bg-surface text-ink-muted",
  "Pending Payment": "bg-accent/20 text-accent-ink",
  "Payment Failed": "bg-danger/10 text-danger",
  Paid: "bg-brand-soft text-brand",
  "Supplier Pending": "bg-accent/20 text-accent-ink",
  Confirmed: "bg-brand text-on-dark",
  Cancelled: "bg-surface text-ink-muted",
  "Refund Pending": "bg-accent/20 text-accent-ink",
  Refunded: "bg-brand-soft text-brand",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={cn("inline-flex rounded-sm px-2 py-0.5 text-xs font-bold", tone[status])}>{status}</span>;
}

export const categoryLabel = { flight: "Flight", hotel: "Hotel", villa: "Villa", resort: "Resort", package: "Holiday package", "custom-package": "Custom package", vehicle: "Vehicle" } as const;

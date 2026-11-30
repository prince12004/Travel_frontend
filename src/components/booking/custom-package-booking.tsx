"use client";

import type { Property } from "@travel/types";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useQuote } from "@/components/builder/use-quote";
import { api } from "@/lib/api";
import { useHydrated } from "@/lib/hooks";
import { formatDate } from "@/lib/format";
import { useBuilder } from "@/lib/stores";
import { BookingForm, Unavailable } from "./booking-form";

/** Re-prices the saved builder draft through the API before booking. */
export function CustomPackageBooking({ properties }: { properties: Property[] }) {
  const hydrated = useHydrated();
  const draft = useBuilder((state) => state.draft);
  const { data: quote, isLoading } = useQuote(draft);

  if (!hydrated || isLoading) return <div className="flex items-center gap-2 py-16 text-ink-muted"><Loader2 className="size-5 animate-spin" /> Checking prices and availability…</div>;
  if (!draft.stays.length || !draft.startDate || !draft.endDate || !quote) return <Unavailable title="Your package isn't ready to book" back={{ href: "/custom-holiday-package", label: "Back to the builder" }}>Add at least one stay and your travel dates first.</Unavailable>;
  if (quote.warnings.length) {
    return (
      <Unavailable title="A few things need fixing first" back={{ href: "/custom-holiday-package", label: "Back to the builder" }}>
        <span className="mt-3 block space-y-1 text-left">{quote.warnings.map((warning) => <span key={warning} className="flex gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{warning}</span>)}</span>
      </Unavailable>
    );
  }

  const stays = draft.stays.map((stay) => {
    const property = properties.find((item) => item.slug === stay.propertySlug);
    const room = property?.rooms.find((item) => item.id === stay.roomId);
    return { stay, property, room };
  });
  const title = `Custom holiday: ${draft.destinations.join(", ")}`;

  return (
    <BookingForm
      slots={[...Array(draft.adults).fill("adult"), ...Array(draft.children).fill("child")]}
      price={quote.breakdown}
      summary={
        <div className="text-sm">
          <p className="font-bold">{title}</p>
          <p className="text-ink-muted">{formatDate(draft.startDate, "d MMM")} – {formatDate(draft.endDate, "d MMM yyyy")} · {quote.nights}N/{quote.days}D</p>
          <ul className="mt-2 list-disc pl-4 text-xs text-ink-muted">{stays.map(({ stay, property, room }) => <li key={stay.propertySlug}>{property?.name}: {stay.rooms} × {room?.name}, {stay.nights}N</li>)}</ul>
        </div>
      }
      quote={{ kind: "custom-package", draft }}
      onSubmit={async (travellers, contact, couponCode) => (await api.bookings.create({ quote: { kind: "custom-package", draft }, travellers, contact, couponCode })).reference}
    />
  );
}

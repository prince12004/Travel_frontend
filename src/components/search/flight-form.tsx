"use client";

import type { Travellers } from "@travel/types";
import { addDays } from "date-fns";
import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { toIsoDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DateField, FieldError, SelectField, TravellersField } from "./fields";

import { TRAVEL_CLASSES } from "@/lib/flights";

function CityCell({ label, value, onChange, invalid, placeholder }: { label: string; value: string; onChange: (value: string) => void; invalid?: boolean; placeholder: string }) {
  return (
    <label className={cn("flex min-h-[84px] min-w-0 flex-col justify-center rounded-md border bg-canvas px-3.5 py-2.5 transition-colors focus-within:border-brand hover:border-brand", invalid ? "border-danger" : "border-line")}>
      <span className="text-xs font-medium text-ink-muted">{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} maxLength={80} className="mt-0.5 w-full min-w-0 bg-transparent text-lg font-bold leading-snug text-ink outline-none placeholder:font-medium placeholder:text-ink-muted/70" />
    </label>
  );
}

/**
 * Flights are booked by our team until a flight supplier is connected: this
 * collects the route and hands over to the enquiry form on /flights.
 */
export function FlightForm() {
  const router = useRouter();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState<Date | undefined>();
  const [travellers, setTravellers] = useState<Travellers>({ adults: 1, children: 0, infants: 0 });
  const [travelClass, setTravelClass] = useState<(typeof TRAVEL_CLASSES)[number]>("Economy");
  const [error, setError] = useState("");
  useEffect(() => setDate(addDays(new Date(), 21)), []);

  const submit = () => {
    if (from.trim().length < 2 || to.trim().length < 2) return setError("Enter the cities you're flying from and to.");
    setError("");
    const query = new URLSearchParams({ from: from.trim(), to: to.trim(), adults: String(travellers.adults), children: String(travellers.children + travellers.infants), class: travelClass });
    if (date) query.set("date", toIsoDate(date));
    router.push(`/flights?${query}#flight-enquiry`);
  };

  return (
    <form onSubmit={(event) => { event.preventDefault(); submit(); }} noValidate>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-[1.3fr_1.3fr_1fr_1fr_1fr]">
        <CityCell label="From" value={from} onChange={setFrom} placeholder="Departure city" invalid={!!error && from.trim().length < 2} />
        <CityCell label="To" value={to} onChange={setTo} placeholder="Destination city" invalid={!!error && to.trim().length < 2} />
        <DateField label="Departure" value={date} min={new Date()} onChange={setDate} />
        <TravellersField value={travellers} onChange={setTravellers} />
        <SelectField label="Class" value={travelClass} options={TRAVEL_CLASSES} onChange={setTravelClass} />
      </div>
      <FieldError>{error}</FieldError>
      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="hidden text-xs text-ink-muted sm:block">Our travel experts find the best fares and call you back.</p>
        <Button type="submit" size="lg" className="w-full sm:w-auto"><Send /> Request Flight Quote</Button>
      </div>
    </form>
  );
}

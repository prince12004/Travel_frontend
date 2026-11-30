"use client";

import type { ForexRate, Travellers, VisaCountry } from "@travel/types";
import { addDays, parseISO } from "date-fns";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { toIsoDate } from "@/lib/format";
import { formatInr } from "@/lib/utils";
import { DateField, FieldError, SelectField, TravellersField } from "./fields";

export interface DestinationOption {
  slug: string;
  name: string;
}

function FormShell({ children, cta, error, onSubmit, columns, note }: { children: ReactNode; cta: string; error?: string; onSubmit: () => void; columns: string; note?: string }) {
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }} noValidate>
      <div className={`grid grid-cols-2 gap-2.5 ${columns}`}>{children}</div>
      <FieldError>{error}</FieldError>
      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="hidden text-xs text-ink-muted sm:block">{note}</p>
        <Button type="submit" size="lg" className="w-full sm:w-auto"><Search /> {cta}</Button>
      </div>
    </form>
  );
}

function useStartDate(offset: number, initial?: string) {
  const [date, setDate] = useState<Date | undefined>(initial ? parseISO(initial) : undefined);
  // Defaults are set after mount so server and client markup stay identical.
  useEffect(() => { if (!initial) setDate(addDays(new Date(), offset)); }, [offset, initial]);
  return [date, setDate] as const;
}

export interface StaySearch {
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  rooms?: number;
  adults?: number;
  children?: number;
}

export function HotelForm({ destinations, basePath = "/hotels", initial }: { destinations: DestinationOption[]; basePath?: string; initial?: StaySearch }) {
  const router = useRouter();
  const [destination, setDestination] = useState(destinations.find((item) => item.slug === (initial?.destination ?? "goa")) ?? destinations[0]);
  const [checkIn, setCheckIn] = useStartDate(21, initial?.checkIn);
  const [checkOut, setCheckOut] = useStartDate(25, initial?.checkOut);
  const [rooms, setRooms] = useState(`${initial?.rooms ?? 1} Room${(initial?.rooms ?? 1) > 1 ? "s" : ""}`);
  const [guests, setGuests] = useState<Travellers>({ adults: initial?.adults ?? 2, children: initial?.children ?? 0, infants: 0 });
  const [error, setError] = useState("");

  const submit = () => {
    if (!checkIn || !checkOut) return setError("Choose your check-in and check-out dates.");
    setError("");
    const query = new URLSearchParams({ destination: destination.slug, checkIn: toIsoDate(checkIn), checkOut: toIsoDate(checkOut), rooms: rooms[0], adults: String(guests.adults), children: String(guests.children + guests.infants) });
    router.push(`${basePath}?${query}`);
  };

  if (!destination) return <p className="py-6 text-center text-sm text-ink-muted">Stays open for booking soon.</p>;
  return (
    <FormShell cta={basePath === "/villas" ? "Search Villas" : basePath === "/resorts" ? "Search Resorts" : "Search Hotels"} error={error} onSubmit={submit} columns="lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]" note="Prices shown per night">
      <div className="col-span-2 lg:col-span-1">
        <SelectField label="City or Destination" value={destination.name} options={destinations.map((item) => item.name)} onChange={(name) => setDestination(destinations.find((item) => item.name === name)!)} hint="Where are you staying?" />
      </div>
      <DateField label="Check-in" value={checkIn} min={new Date()} onChange={(date) => { setCheckIn(date); if (checkOut && checkOut <= date) setCheckOut(addDays(date, 1)); }} />
      <DateField label="Check-out" value={checkOut} min={checkIn ? addDays(checkIn, 1) : new Date()} onChange={setCheckOut} />
      <SelectField label="Rooms" value={rooms} options={["1 Room", "2 Rooms", "3 Rooms", "4 Rooms"]} onChange={setRooms} hint="Up to 4 per booking" />
      <TravellersField label="Guests" value={guests} onChange={setGuests} />
    </FormShell>
  );
}

const durations = ["Any duration", "Up to 5 nights", "6 to 7 nights", "8 nights or more"] as const;
export const durationParam: Record<(typeof durations)[number], string> = { "Any duration": "", "Up to 5 nights": "short", "6 to 7 nights": "week", "8 nights or more": "long" };

export function HolidayForm({ destinations }: { destinations: DestinationOption[] }) {
  const router = useRouter();
  const [destination, setDestination] = useState(destinations[0]);
  const [start, setStart] = useStartDate(30);
  const [duration, setDuration] = useState<(typeof durations)[number]>("Any duration");
  const [travellers, setTravellers] = useState<Travellers>({ adults: 2, children: 0, infants: 0 });

  const submit = () => {
    const query = new URLSearchParams({ destination: destination.slug, adults: String(travellers.adults), children: String(travellers.children) });
    if (durationParam[duration]) query.set("duration", durationParam[duration]);
    if (start) query.set("from", toIsoDate(start));
    router.push(`/holidays?${query}`);
  };

  return (
    <FormShell cta="Search Holidays" onSubmit={submit} columns="lg:grid-cols-[1.6fr_1fr_1.2fr_1fr]" note="Every package can be customised">
      <div className="col-span-2 lg:col-span-1">
        <SelectField label="Destination" value={destination.name} options={destinations.map((item) => item.name)} onChange={(name) => setDestination(destinations.find((item) => item.name === name)!)} hint="International and India" />
      </div>
      <DateField label="Travel From" value={start} min={new Date()} onChange={setStart} />
      <SelectField label="Duration" value={duration} options={durations} onChange={setDuration} hint="Flexible itineraries" />
      <TravellersField value={travellers} onChange={setTravellers} />
    </FormShell>
  );
}

export function VisaForm({ countries }: { countries: VisaCountry[] }) {
  const router = useRouter();
  const [country, setCountry] = useState(countries[0]);
  const [visaType, setVisaType] = useState(countries[0].types[0]);
  const [travelDate, setTravelDate] = useStartDate(45);
  const [applicants, setApplicants] = useState("1 Applicant");

  const submit = () => {
    const query = new URLSearchParams({ country: country.slug, type: visaType, applicants: applicants[0] });
    if (travelDate) query.set("date", toIsoDate(travelDate));
    router.push(`/visa?${query}#visa-details`);
  };

  return (
    <FormShell cta="Check Visa Details" onSubmit={submit} columns="lg:grid-cols-[1.6fr_1.2fr_1fr_1fr]" note="Indian passport holders">
      <div className="col-span-2 lg:col-span-1">
        <SelectField label="Destination Country" value={country.country} options={countries.map((item) => item.country)} hint="Passport: India" onChange={(name) => { const next = countries.find((item) => item.country === name)!; setCountry(next); setVisaType(next.types[0]); }} />
      </div>
      <SelectField label="Visa Type" value={visaType} options={country.types} onChange={setVisaType} />
      <DateField label="Travel Date" value={travelDate} min={new Date()} onChange={setTravelDate} />
      <SelectField label="Applicants" value={applicants} options={["1 Applicant", "2 Applicants", "3 Applicants", "4 Applicants", "5 Applicants"]} onChange={setApplicants} />
    </FormShell>
  );
}

const amounts = ["500", "1000", "2000", "5000", "10000"] as const;

export function ForexForm({ rates, services }: { rates: ForexRate[]; services: string[] }) {
  const router = useRouter();
  const [service, setService] = useState(services[0]);
  const [code, setCode] = useState(rates[0].code);
  const [amount, setAmount] = useState<(typeof amounts)[number]>("1000");
  const [city, setCity] = useState("New Delhi");
  const rate = useMemo(() => rates.find((item) => item.code === code) ?? rates[0], [rates, code]);

  const submit = () => router.push(`/forex?${new URLSearchParams({ service, currency: code, amount, city })}#forex-quote`);

  return (
    <FormShell cta="Get Forex Quote" onSubmit={submit} columns="lg:grid-cols-[1.2fr_1fr_1fr_1fr]" note="Indicative rates; final rate on confirmation">
      <SelectField label="Service" value={service} options={services} onChange={setService} />
      <SelectField label="Currency" value={code} options={rates.map((item) => item.code)} onChange={setCode} hint={rate.name} />
      <SelectField label={`Amount (${code})`} value={amount} options={amounts} onChange={setAmount} hint={`≈ ${formatInr(rate.rate * Number(amount))}`} />
      <SelectField label="Your City" value={city} options={["New Delhi", "Mumbai", "Bengaluru", "Chennai", "Hyderabad", "Kolkata", "Pune"]} onChange={setCity} />
    </FormShell>
  );
}

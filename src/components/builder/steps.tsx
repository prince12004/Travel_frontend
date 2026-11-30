"use client";

import { useQuery } from "@tanstack/react-query";
import type { CustomPackageDraft, CustomStaySelection, Property } from "@travel/types";
import { addDays, format, parseISO } from "date-fns";
import { BedDouble, Briefcase, Car, Check, Minus, Plus, Search, Trash2, Users } from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";
import { nightsBetween } from "@travel/pricing";
import { TextInput } from "@/components/ui/form-fields";
import { api } from "@/lib/api";
import { cn, formatInr } from "@/lib/utils";
import { cityOptions, type BuilderCatalog } from "./types";

type Update = (patch: Partial<CustomPackageDraft>) => void;

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (value: number) => void; label: string }) {
  return (
    <div className="flex items-center gap-1">
      <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="grid size-9 place-items-center rounded-md border border-line text-brand disabled:opacity-30"><Minus className="size-4" /></button>
      <span className="w-8 text-center font-bold tabular-nums" aria-label={label}>{value}</span>
      <button type="button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="grid size-9 place-items-center rounded-md border border-line text-brand disabled:opacity-30"><Plus className="size-4" /></button>
    </div>
  );
}

export function DestinationStep({ draft, update, catalog }: { draft: CustomPackageDraft; update: Update; catalog: BuilderCatalog }) {
  const cities = useMemo(() => cityOptions(catalog.properties), [catalog.properties]);
  const countries = [...new Set(cities.map((city) => city.country))];
  const [country, setCountry] = useState("All");
  const [query, setQuery] = useState("");
  const shown = cities.filter((city) => (country === "All" || city.country === country) && `${city.city} ${city.country}`.toLowerCase().includes(query.trim().toLowerCase()));

  const toggle = (city: string) => {
    const selected = draft.destinations.includes(city);
    update({
      destinations: selected ? draft.destinations.filter((item) => item !== city) : [...draft.destinations, city],
      stays: selected ? draft.stays.filter((stay) => catalog.properties.find((property) => property.slug === stay.propertySlug)?.city !== city) : draft.stays,
    });
  };

  return (
    <div>
      <p className="text-ink-muted">Choose one or more places. You can combine cities in the same trip.</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <span className="sr-only">Search destinations</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a city or country" className="h-11 w-full rounded-md border border-line bg-canvas pl-9 pr-3 text-base outline-none focus:border-brand sm:text-sm" />
        </label>
        <select value={country} onChange={(event) => setCountry(event.target.value)} aria-label="Country" className="h-11 rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand">
          <option>All</option>
          {countries.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        {shown.map((city) => {
          const selected = draft.destinations.includes(city.city);
          return (
            <li key={city.city}>
              <button type="button" aria-pressed={selected} onClick={() => toggle(city.city)} className={cn("group relative block aspect-[4/3] w-full overflow-hidden rounded-lg text-left ring-offset-2 transition", selected && "ring-2 ring-brand")}>
                <Image src={city.image} alt="" fill sizes="(max-width: 768px) 50vw, 260px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-brand-deep/90 via-brand-deep/20 to-transparent" />
                {selected && <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-accent text-accent-ink"><Check className="size-4" /></span>}
                <span className="absolute inset-x-0 bottom-0 p-3 text-on-dark"><span className="block font-display text-xl font-semibold">{city.city}</span><span className="text-xs text-on-dark/85">{city.country}</span></span>
              </button>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && <p className="mt-6 text-sm text-ink-muted">No destination matches “{query}”.</p>}
    </div>
  );
}

function StayOption({ property, draft, update }: { property: Property; draft: CustomPackageDraft; update: Update }) {
  const stay = draft.stays.find((item) => item.propertySlug === property.slug);
  const room = property.rooms.find((item) => item.id === stay?.roomId) ?? property.rooms[0];
  const month = draft.startDate ? draft.startDate.slice(0, 7) : null;
  const { data: availability } = useQuery({ queryKey: ["availability", property.slug, month], queryFn: () => api.properties.availability(property.slug, month!), enabled: !!month });
  const left = draft.startDate ? availability?.[draft.startDate]?.[room.id] : undefined;

  const setStay = (patch: Partial<CustomStaySelection>) => {
    const current = stay ?? { propertySlug: property.slug, roomId: property.rooms[0].id, rooms: 1, nights: 2 };
    update({ stays: [...draft.stays.filter((item) => item.propertySlug !== property.slug), { ...current, ...patch }] });
  };

  return (
    <li className={cn("overflow-hidden rounded-lg border bg-canvas", stay ? "border-brand" : "border-line")}>
      <div className="grid sm:grid-cols-[200px_1fr]">
        <div className="relative aspect-[16/10] sm:aspect-auto"><Image src={property.images[0]} alt="" fill sizes="(max-width: 640px) 100vw, 200px" className="object-cover" /></div>
        <div className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-brand">{property.type}</p>
              <h3 className="font-bold">{property.name}</h3>
              <p className="text-xs text-ink-muted">{property.city}, {property.country}</p>
            </div>
            {stay ? (
              <button type="button" onClick={() => update({ stays: draft.stays.filter((item) => item.propertySlug !== property.slug) })} className="flex items-center gap-1 text-xs font-semibold text-danger hover:underline"><Trash2 className="size-3.5" /> Remove</button>
            ) : (
              <button type="button" onClick={() => setStay({})} className="h-9 rounded-md bg-brand px-4 text-sm font-semibold text-on-dark hover:bg-brand-hover">Add stay</button>
            )}
          </div>
          {stay && (
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
              <label className="text-xs font-medium">Room
                <select value={stay.roomId} onChange={(event) => setStay({ roomId: event.target.value })} className="mt-1 h-10 w-full rounded-md border border-line bg-canvas px-2 text-sm outline-none focus:border-brand">
                  {property.rooms.map((item) => <option key={item.id} value={item.id}>{item.name} · {formatInr(item.pricePerNight)}/night</option>)}
                </select>
              </label>
              <div className="text-xs font-medium">Rooms<Stepper label="rooms" value={stay.rooms} min={1} max={room.inventory} onChange={(rooms) => setStay({ rooms })} /></div>
              <div className="text-xs font-medium">Nights<Stepper label="nights" value={stay.nights} min={1} max={14} onChange={(nights) => setStay({ nights })} /></div>
            </div>
          )}
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
            <span className="flex items-center gap-1"><BedDouble className="size-3.5" aria-hidden /> From {formatInr(Math.min(...property.rooms.map((item) => item.pricePerNight)))} per night</span>
            {draft.startDate && left !== undefined && <span className={left === 0 ? "font-semibold text-danger" : "font-semibold text-brand"}>{left === 0 ? `${room.name} sold out on ${format(parseISO(draft.startDate), "d MMM")}` : `${left} ${room.name} left on ${format(parseISO(draft.startDate), "d MMM")}`}</span>}
            {!draft.startDate && <span>Add travel dates to check availability</span>}
          </p>
        </div>
      </div>
    </li>
  );
}

export function StayStep({ draft, update, catalog }: { draft: CustomPackageDraft; update: Update; catalog: BuilderCatalog }) {
  const groups = draft.destinations.map((city) => ({ city, properties: catalog.properties.filter((property) => property.city === city) }));
  return (
    <div className="space-y-8">
      {groups.map((group) => (
        <section key={group.city}>
          <h3 className="font-display text-2xl font-semibold">Stays in {group.city}</h3>
          <ul className="mt-4 space-y-3">{group.properties.map((property) => <StayOption key={property.slug} property={property} draft={draft} update={update} />)}</ul>
        </section>
      ))}
    </div>
  );
}

export function VehicleStep({ draft, update, catalog }: { draft: CustomPackageDraft; update: Update; catalog: BuilderCatalog }) {
  const travellers = draft.adults + draft.children;
  return (
    <div>
      <p className="text-ink-muted">A private vehicle with driver for the whole trip. Fuel, tolls and parking are included in the day rate.</p>
      <ul className="mt-5 grid gap-3 md:grid-cols-2">
        <li>
          <button type="button" aria-pressed={!draft.vehicleId} onClick={() => update({ vehicleId: undefined })} className={cn("flex h-full w-full items-center gap-3 rounded-lg border p-4 text-left", !draft.vehicleId ? "border-brand bg-brand-soft" : "border-line hover:border-brand")}>
            <Car className="size-6 text-ink-muted" aria-hidden /><span><span className="block font-bold">No vehicle</span><span className="text-sm text-ink-muted">I&apos;ll arrange my own transport</span></span>
          </button>
        </li>
        {catalog.vehicles.map((vehicle) => {
          const selected = draft.vehicleId === vehicle.id;
          const small = travellers > vehicle.seats;
          return (
            <li key={vehicle.id}>
              <button type="button" aria-pressed={selected} onClick={() => update({ vehicleId: vehicle.id })} className={cn("h-full w-full rounded-lg border p-4 text-left", selected ? "border-brand bg-brand-soft" : "border-line hover:border-brand")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-3">
                    <Car className="size-6 shrink-0 text-brand" aria-hidden />
                    <div><span className="block font-bold">{vehicle.name}</span><span className="text-xs text-ink-muted">{vehicle.examples}</span></div>
                  </div>
                  <span className="text-right"><span className="block font-bold tabular-nums">{formatInr(vehicle.perDay)}</span><span className="text-xs text-ink-muted">per day</span></span>
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <span className="flex items-center gap-1"><Users className="size-3.5 text-brand" aria-hidden /> {vehicle.seats} seats</span>
                  <span className="flex items-center gap-1"><Briefcase className="size-3.5 text-brand" aria-hidden /> {vehicle.luggage} bags</span>
                  <span>Driver {formatInr(vehicle.driverAllowancePerDay)}/day</span>
                  <span>{formatInr(vehicle.perKm)}/km over {vehicle.minKmPerDay} km/day</span>
                </div>
                <p className="mt-2 text-xs text-ink-muted">{vehicle.features.join(" · ")}</p>
                {small && <p className="mt-2 text-xs font-semibold text-danger">Too small for {travellers} travellers</p>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DetailsStep({ draft, update, errors }: { draft: CustomPackageDraft; update: Update; errors: Record<string, string> }) {
  const today = format(new Date(), "yyyy-MM-dd");
  const nights = draft.startDate && draft.endDate ? nightsBetween(draft.startDate, draft.endDate) : 0;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Travel start date" name="startDate" type="date" min={today} value={draft.startDate ?? ""} error={errors.startDate} onChange={(event) => {
          const startDate = event.target.value;
          const stayNights = draft.stays.reduce((total, stay) => total + stay.nights, 0) || 4;
          update({ startDate, endDate: draft.endDate && draft.endDate > startDate ? draft.endDate : format(addDays(parseISO(startDate), stayNights), "yyyy-MM-dd") });
        }} />
        <TextInput label="End date" name="endDate" type="date" min={draft.startDate || today} value={draft.endDate ?? ""} error={errors.endDate} onChange={(event) => update({ endDate: event.target.value })} />
      </div>
      {nights > 0 && <p className="rounded-md bg-brand-soft px-4 py-3 text-sm font-semibold text-brand">{nights} nights / {nights + 1} days</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-md border border-line px-4 py-3"><span><span className="block text-sm font-semibold">Adults</span><span className="text-xs text-ink-muted">12+ years</span></span><Stepper label="adults" value={draft.adults} min={1} max={20} onChange={(adults) => update({ adults })} /></div>
        <div className="flex items-center justify-between rounded-md border border-line px-4 py-3"><span><span className="block text-sm font-semibold">Children</span><span className="text-xs text-ink-muted">2–11 years</span></span><Stepper label="children" value={draft.children} min={0} max={10} onChange={(children) => update({ children })} /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Pickup location" name="pickup" placeholder="e.g. Goa airport (GOX)" value={draft.pickup} error={errors.pickup} onChange={(event) => update({ pickup: event.target.value })} />
        <TextInput label="Drop location" name="drop" placeholder="Same as pickup if blank" value={draft.drop} onChange={(event) => update({ drop: event.target.value })} />
      </div>
    </div>
  );
}

export function ServicesStep({ draft, update, catalog }: { draft: CustomPackageDraft; update: Update; catalog: BuilderCatalog }) {
  const unit = { "per-trip": "per trip", "per-day": "per day", "per-person": "per traveller", "per-person-per-day": "per traveller per day" } as const;
  const toggle = (id: string) => update({ services: draft.services.some((item) => item.id === id) ? draft.services.filter((item) => item.id !== id) : [...draft.services, { id, quantity: 1 }] });
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {catalog.services.map((service) => {
        const selected = draft.services.some((item) => item.id === service.id);
        return (
          <li key={service.id}>
            <label className={cn("flex h-full cursor-pointer gap-3 rounded-lg border p-4", selected ? "border-brand bg-brand-soft" : "border-line hover:border-brand")}>
              <input type="checkbox" checked={selected} onChange={() => toggle(service.id)} className="mt-1 size-4 accent-[var(--brand)]" />
              <span className="flex-1">
                <span className="flex items-start justify-between gap-3"><span className="font-bold">{service.name}</span><span className="text-right text-sm font-bold tabular-nums">{formatInr(service.amount)}<span className="block text-xs font-normal text-ink-muted">{unit[service.unit]}</span></span></span>
                <span className="mt-1 block text-sm text-ink-muted">{service.description}</span>
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

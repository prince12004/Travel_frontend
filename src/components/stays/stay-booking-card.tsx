"use client";

import { nightsBetween, priceStay } from "@travel/pricing";
import type { PricingRules, Property } from "@travel/types";
import { addDays, format } from "date-fns";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FavouriteButton } from "@/components/site/favourite-button";
import { Button } from "@/components/ui/button";
import { formatInr } from "@/lib/utils";

interface Initial {
  checkIn?: string;
  checkOut?: string;
  rooms?: number;
  adults?: number;
  children?: number;
  roomId?: string;
}

export function StayBookingCard({ property, rules, initial }: { property: Property; rules: PricingRules; initial: Initial }) {
  const [checkIn, setCheckIn] = useState(initial.checkIn ?? "");
  const [checkOut, setCheckOut] = useState(initial.checkOut ?? "");
  const [roomId, setRoomId] = useState(initial.roomId ?? property.rooms[0].id);
  const [rooms, setRooms] = useState(initial.rooms ?? 1);
  const [adults, setAdults] = useState(initial.adults ?? 2);
  const [children, setChildren] = useState(initial.children ?? 0);
  const [minDate, setMinDate] = useState("");

  // Dates depend on today, so defaults are set after mount.
  useEffect(() => {
    const today = new Date();
    setMinDate(format(today, "yyyy-MM-dd"));
    if (!initial.checkIn) setCheckIn(format(addDays(today, 21), "yyyy-MM-dd"));
    if (!initial.checkOut) setCheckOut(format(addDays(today, 24), "yyyy-MM-dd"));
  }, [initial.checkIn, initial.checkOut]);

  // Room cards on the page select a room through the URL hash.
  useEffect(() => {
    const sync = () => {
      const match = window.location.hash.match(/^#book-(.+)$/);
      if (match && property.rooms.some((room) => room.id === match[1])) setRoomId(match[1]);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [property.rooms]);

  const room = property.rooms.find((item) => item.id === roomId) ?? property.rooms[0];
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const capacity = (room.maxAdults + room.maxChildren) * rooms;
  const tooMany = adults > room.maxAdults * rooms || adults + children > capacity;
  const price = nights > 0 ? priceStay(room, nights, rooms, rules, checkIn) : null;
  const href = `/booking/hotel?${new URLSearchParams({ property: property.slug, room: room.id, checkIn, checkOut, rooms: String(rooms), adults: String(adults), children: String(children) })}`;
  const input = "mt-1.5 h-11 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand";

  return (
    <div id="book" className="scroll-mt-28 rounded-lg bg-canvas p-5 shadow-panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-ink-muted">{room.name}</p>
          <p className="text-2xl font-bold tabular-nums">{formatInr(room.pricePerNight)}<span className="ml-1 text-xs font-normal text-ink-muted">per night</span></p>
        </div>
        <FavouriteButton item={{ kind: "property", slug: property.slug, title: property.name, image: property.images[0], href: `/${property.type}s/${property.slug}` }} className="border border-line shadow-none" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="text-sm font-medium">Check-in<input type="date" value={checkIn} min={minDate} onChange={(event) => { setCheckIn(event.target.value); if (checkOut <= event.target.value) setCheckOut(format(addDays(new Date(event.target.value), 1), "yyyy-MM-dd")); }} className={input} /></label>
        <label className="text-sm font-medium">Check-out<input type="date" value={checkOut} min={checkIn || minDate} onChange={(event) => setCheckOut(event.target.value)} className={input} /></label>
        <label className="col-span-2 text-sm font-medium">Room type
          <select value={roomId} onChange={(event) => setRoomId(event.target.value)} className={input}>{property.rooms.map((item) => <option key={item.id} value={item.id}>{item.name} · {formatInr(item.pricePerNight)}</option>)}</select>
        </label>
        <label className="text-sm font-medium">{property.type === "villa" ? "Units" : "Rooms"}
          <select value={rooms} onChange={(event) => setRooms(Number(event.target.value))} className={input}>{Array.from({ length: Math.min(room.inventory, 4) }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}</select>
        </label>
        <label className="text-sm font-medium">Adults
          <select value={adults} onChange={(event) => setAdults(Number(event.target.value))} className={input}>{Array.from({ length: 16 }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}</select>
        </label>
        <label className="text-sm font-medium">Children
          <select value={children} onChange={(event) => setChildren(Number(event.target.value))} className={input}>{Array.from({ length: 7 }, (_, index) => <option key={index} value={index}>{index}</option>)}</select>
        </label>
      </div>
      {tooMany && <p role="alert" className="mt-3 text-sm font-medium text-danger">{rooms} × {room.name} sleeps up to {room.maxAdults * rooms} adults and {capacity} guests in total. Add a room or choose a larger one.</p>}
      {nights <= 0 && checkIn && checkOut && <p role="alert" className="mt-3 text-sm font-medium text-danger">Check-out must be after check-in.</p>}
      {price && (
        <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
          {price.lines.map((line) => <div key={line.label} className="flex justify-between gap-3"><dt className="text-ink-muted">{line.label}{line.detail && <span className="block text-xs">{line.detail}</span>}</dt><dd className="tabular-nums">{line.kind === "discount" ? "−" : ""}{formatInr(line.amount)}</dd></div>)}
          <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total for {nights} night{nights > 1 ? "s" : ""}</dt><dd className="tabular-nums text-brand">{formatInr(price.total)}</dd></div>
        </dl>
      )}
      <Button size="lg" className="mt-4 w-full" asChild disabled={!price || tooMany}>
        {price && !tooMany ? <Link href={href}>Book Now</Link> : <span aria-disabled className="pointer-events-none opacity-50">Book Now</span>}
      </Button>
      <p className="mt-2 text-center text-xs text-ink-muted">Availability is re-checked before payment.</p>
    </div>
  );
}

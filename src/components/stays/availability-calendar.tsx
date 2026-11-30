"use client";

import { useQuery } from "@tanstack/react-query";
import type { Room } from "@travel/types";
import { addMonths, eachDayOfInterval, endOfMonth, format, getDay, isBefore, startOfDay, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Month view of rooms left for one room type. */
export function AvailabilityCalendar({ slug, rooms }: { slug: string; rooms: Room[] }) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [roomId, setRoomId] = useState(rooms[0].id);
  const key = format(month, "yyyy-MM");
  const { data, isLoading } = useQuery({ queryKey: ["availability", slug, key], queryFn: () => api.properties.availability(slug, key) });
  const today = startOfDay(new Date());
  const days = eachDayOfInterval({ start: month, end: endOfMonth(month) });
  const canGoBack = isBefore(startOfMonth(new Date()), month);

  return (
    <div className="rounded-lg border border-line p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous month" disabled={!canGoBack} onClick={() => setMonth((value) => addMonths(value, -1))} className="grid size-9 place-items-center rounded-md text-brand hover:bg-brand-soft disabled:opacity-30"><ChevronLeft className="size-4" /></button>
          <span className="w-32 text-center text-sm font-bold">{format(month, "MMMM yyyy")}</span>
          <button type="button" aria-label="Next month" onClick={() => setMonth((value) => addMonths(value, 1))} className="grid size-9 place-items-center rounded-md text-brand hover:bg-brand-soft"><ChevronRight className="size-4" /></button>
        </div>
        {rooms.length > 1 && (
          <select value={roomId} onChange={(event) => setRoomId(event.target.value)} aria-label="Room type" className="h-9 rounded-md border border-line bg-canvas px-2 text-sm outline-none focus:border-brand">
            {rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
          </select>
        )}
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs" role="grid" aria-label={`Availability for ${format(month, "MMMM yyyy")}`}>
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <div key={day} className="py-1 font-semibold text-ink-muted">{day}</div>)}
        {Array.from({ length: getDay(month) }, (_, index) => <div key={`pad-${index}`} />)}
        {days.map((day) => {
          const past = isBefore(day, today);
          const left = data?.[format(day, "yyyy-MM-dd")]?.[roomId];
          const state = past ? "past" : left === undefined ? "loading" : left === 0 ? "full" : left <= 2 ? "low" : "open";
          return (
            <div key={day.toISOString()} className={cn("rounded-sm py-2", state === "open" && "bg-brand-soft text-brand", state === "low" && "bg-accent/20 text-accent-ink", state === "full" && "bg-surface text-ink-muted line-through", state === "past" && "text-ink-muted/40")}>
              <div className="font-semibold">{format(day, "d")}</div>
              {state === "low" && <div className="text-[10px]">{left} left</div>}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-brand-soft" /> Available</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-accent/20" /> Few left</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-surface" /> Sold out</span>
        {isLoading && <Loader2 className="size-3.5 animate-spin" aria-label="Loading availability" />}
      </div>
    </div>
  );
}

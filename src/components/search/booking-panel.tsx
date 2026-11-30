"use client";

import type { ForexRate, SearchTab, VisaCountry } from "@travel/types";
import { motion } from "framer-motion";
import { BadgeIndianRupee, Hotel, Palmtree, Plane, Stamp, type LucideIcon } from "lucide-react";
import { useExperience } from "@/components/layout/experience-provider";
import { cn } from "@/lib/utils";
import { FlightForm } from "./flight-form";
import { ForexForm, HolidayForm, HotelForm, VisaForm, type DestinationOption } from "./other-forms";

const tabs: { id: SearchTab; label: string; icon: LucideIcon }[] = [
  { id: "flights", label: "Flights", icon: Plane },
  { id: "hotels", label: "Hotels", icon: Hotel },
  { id: "holidays", label: "Holiday Packages", icon: Palmtree },
  { id: "visa", label: "Visa", icon: Stamp },
  { id: "forex", label: "Forex", icon: BadgeIndianRupee },
];

export interface SearchCatalog {
  destinations: DestinationOption[];
  visaCountries: VisaCountry[];
  forexRates: ForexRate[];
  forexServices: string[];
}

export function BookingPanel({ catalog }: { catalog: SearchCatalog }) {
  const { tab: chosen, setTab } = useExperience();
  // A tab shows only once Admin has entered what it searches.
  const ready: Record<SearchTab, boolean> = { flights: true, hotels: catalog.destinations.length > 0, holidays: catalog.destinations.length > 0, visa: catalog.visaCountries.length > 0, forex: catalog.forexRates.length > 0 && catalog.forexServices.length > 0 };
  const available = tabs.filter((item) => ready[item.id]);
  const tab = ready[chosen] ? chosen : "flights";

  return (
    <div id="booking" className="scroll-mt-24">
      <div role="tablist" aria-label="Choose what to book" className="no-scrollbar flex gap-1 overflow-x-auto">
        {available.map((item) => {
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              role="tab"
              type="button"
              id={`tab-${item.id}`}
              aria-selected={active}
              aria-controls="booking-form"
              onClick={() => setTab(item.id)}
              className={cn("relative flex shrink-0 items-center gap-2 rounded-t-md px-4 py-3 text-sm font-semibold transition-colors md:px-6", active ? "text-brand" : "bg-brand-deep/75 text-on-dark backdrop-blur-sm hover:bg-brand-deep")}
            >
              {active && <motion.span layoutId="booking-tab" className="absolute inset-0 rounded-t-md bg-canvas" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <item.icon className="relative size-4" aria-hidden />
              <span className="relative">{item.label}</span>
            </button>
          );
        })}
      </div>
      <div id="booking-form" role="tabpanel" aria-labelledby={`tab-${tab}`} className="rounded-b-lg rounded-tr-lg bg-canvas p-4 shadow-panel md:p-6">
        {/* Forms stay mounted so a half-filled search survives switching tabs. */}
        <div hidden={tab !== "flights"}><FlightForm /></div>
        {ready.hotels && <div hidden={tab !== "hotels"}><HotelForm destinations={catalog.destinations} /></div>}
        {ready.holidays && <div hidden={tab !== "holidays"}><HolidayForm destinations={catalog.destinations} /></div>}
        {ready.visa && <div hidden={tab !== "visa"}><VisaForm countries={catalog.visaCountries} /></div>}
        {ready.forex && <div hidden={tab !== "forex"}><ForexForm rates={catalog.forexRates} services={catalog.forexServices} /></div>}
      </div>
    </div>
  );
}

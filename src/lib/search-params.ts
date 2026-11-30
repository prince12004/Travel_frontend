import type { FlightSearchParams, TravelClass, TripType } from "@travel/types";

type Params = Record<string, string | string[] | undefined>;

export const param = (params: Params, key: string) => {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
};

const classes: TravelClass[] = ["Economy", "Premium Economy", "Business", "First Class"];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function flightQuery(search: FlightSearchParams) {
  return new URLSearchParams({
    trip: search.trip,
    legs: search.legs.map((leg) => `${leg.from}.${leg.to}.${leg.date}`).join("~"),
    adults: String(search.adults),
    children: String(search.children),
    infants: String(search.infants),
    class: search.travelClass,
  }).toString();
}

/** Reads a flight search from the URL, rejecting anything malformed. */
export function parseFlightQuery(params: Params): FlightSearchParams | null {
  const trip = param(params, "trip") as TripType | undefined;
  const raw = param(params, "legs");
  if (!trip || !["one-way", "round-trip", "multi-city"].includes(trip) || !raw) return null;
  const legs = raw.split("~").map((part) => {
    const [from, to, date] = part.split(".");
    return { from: from?.toUpperCase() ?? "", to: to?.toUpperCase() ?? "", date: date ?? "" };
  });
  if (legs.length === 0 || legs.length > 4 || legs.some((leg) => !/^[A-Z]{3}$/.test(leg.from) || !/^[A-Z]{3}$/.test(leg.to) || !ISO_DATE.test(leg.date) || leg.from === leg.to)) return null;
  const count = (key: string, min: number, max: number, fallback: number) => {
    const value = Number(param(params, key) ?? fallback);
    return Number.isInteger(value) ? Math.min(Math.max(value, min), max) : fallback;
  };
  const adults = count("adults", 1, 9, 1);
  const travelClass = (classes.find((item) => item === param(params, "class")) ?? "Economy") as TravelClass;
  return { trip, legs, adults, children: count("children", 0, 9 - adults, 0), infants: count("infants", 0, adults, 0), travelClass };
}

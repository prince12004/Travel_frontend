import type { AddOnService, Property, Vehicle } from "@travel/types";

export interface BuilderCatalog {
  properties: Property[];
  vehicles: Vehicle[];
  services: AddOnService[];
}

export interface CityOption {
  city: string;
  country: string;
  destinationSlug: string;
  image: string;
}

export const builderSteps = ["Destination", "Stay", "Vehicle", "Travel details", "Add-ons", "Price", "Finish"] as const;

export function cityOptions(properties: Property[]): CityOption[] {
  const seen = new Map<string, CityOption>();
  for (const property of properties) if (!seen.has(property.city)) seen.set(property.city, { city: property.city, country: property.country, destinationSlug: property.destinationSlug, image: property.images[0] });
  return [...seen.values()];
}

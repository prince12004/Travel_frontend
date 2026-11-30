import type { SearchCatalog } from "@/components/search/booking-panel";
import { api } from "./api";

export async function searchCatalog(): Promise<SearchCatalog> {
  const [destinations, visaCountries, forexRates, forexServices] = await Promise.all([
    api.destinations.list(),
    api.catalog.visaCountries(),
    api.catalog.forexRates(),
    api.catalog.forexServices(),
  ]);
  return { destinations: destinations.map(({ slug, name }) => ({ slug, name })), visaCountries, forexRates, forexServices };
}

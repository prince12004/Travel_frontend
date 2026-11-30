"use client";

import { useQuery } from "@tanstack/react-query";
import type { CustomPackageDraft } from "@travel/types";
import { api } from "@/lib/api";

/** Quotes go through the API so prices come from the server. */
export function useQuote(draft: CustomPackageDraft) {
  // Saving or renaming the draft shouldn't trigger a new quote, so id and timestamp stay out of the key.
  const priced = { destinations: draft.destinations, stays: draft.stays, vehicleId: draft.vehicleId, startDate: draft.startDate, endDate: draft.endDate, adults: draft.adults, children: draft.children, services: draft.services };
  return useQuery({ queryKey: ["custom-quote", priced], queryFn: () => api.pricing.customPackage(draft), placeholderData: (previous) => previous });
}

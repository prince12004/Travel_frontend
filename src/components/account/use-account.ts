"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";

export function useMyBookings() {
  const email = useSession((state) => state.session?.user.email);
  return useQuery({ queryKey: ["bookings", email], queryFn: () => api.bookings.mine(), enabled: !!email });
}

export function useMyLeads() {
  const email = useSession((state) => state.session?.user.email);
  return useQuery({ queryKey: ["leads", email], queryFn: () => api.leads.mine(), enabled: !!email });
}

export function useMyReviews() {
  const email = useSession((state) => state.session?.user.email);
  return useQuery({ queryKey: ["reviews", email], queryFn: () => api.reviews.mine(), enabled: !!email });
}

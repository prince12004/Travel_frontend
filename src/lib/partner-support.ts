import type { SupportAdapter } from "@/components/support/tickets";
import { partnerApi } from "./partner-api";

/** Support tickets for vendors and agents, through the partner session. */
export const partnerSupport: SupportAdapter = {
  list: () => partnerApi("/me/tickets"),
  open: (input) => partnerApi("/me/tickets", { method: "POST", body: input }),
  get: (reference) => partnerApi(`/me/tickets/${encodeURIComponent(reference)}`),
  reply: (reference, message) => partnerApi(`/me/tickets/${encodeURIComponent(reference)}/messages`, { method: "POST", body: { message } }),
  close: (reference) => partnerApi(`/me/tickets/${encodeURIComponent(reference)}/close`, { method: "POST" }),
};

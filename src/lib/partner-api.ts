import { createPortalClient } from "./portal-client";

/** Agent and vendor portal session (its own storage and refresh cookie). */
const partner = createPortalClient("partner", "mt.partner-session");

export { qs, type Paged } from "./portal-client";
export const usePartnerSession = partner.useSession;
export const partnerApi = partner.api;
export const partnerDownload = partner.download;
export const partnerLogin = partner.login;
export const partnerLogout = partner.logout;
export const partnerRegister = (body: unknown) => partner.start("/partners/register", body);

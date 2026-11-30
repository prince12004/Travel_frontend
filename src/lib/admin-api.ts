import { createPortalClient } from "./portal-client";

/** Staff sessions are kept apart from customer and partner sessions (separate storage and refresh cookie). */
const admin = createPortalClient("admin", "mt.admin-session");

export { API_URL, PortalApiError as AdminApiError, qs, type Paged } from "./portal-client";
export const useAdminSession = admin.useSession;
export const adminApi = admin.api;
export const adminDownload = admin.download;
export const adminLogin = async (email: string, password: string) => { await admin.login(email, password); };
export const adminLogout = admin.logout;

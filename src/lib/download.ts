import type { AuthSession } from "@travel/types";
import { currentSession, useSession } from "./session";

import { API_URL as API } from "./config";

/**
 * Downloads a PDF the signed-in customer is allowed to see (invoice, voucher).
 * Refreshes an expired session once, like the API client does.
 */
export async function downloadCustomerPdf(path: string, fallbackName: string) {
  const fetchWith = (token?: string) => fetch(`${API}/api/v1${path}`, { credentials: "include", headers: token ? { Authorization: `Bearer ${token}` } : {} });
  let response = await fetchWith(currentSession()?.accessToken);
  if (response.status === 401) {
    const refreshed = await fetch(`${API}/api/v1/auth/refresh`, { method: "POST", credentials: "include" });
    if (refreshed.ok) {
      const session = (await refreshed.json()) as AuthSession;
      useSession.getState().setSession(session);
      response = await fetchWith(session.accessToken);
    }
  }
  if (!response.ok) throw new Error(((await response.json().catch(() => ({}))) as { message?: string }).message ?? "Couldn't download the document.");
  const url = URL.createObjectURL(await response.blob());
  const name = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? fallbackName;
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

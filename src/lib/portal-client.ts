import type { AuthSession } from "@travel/types";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export { API_URL } from "./config";
import { API_URL } from "./config";

export class PortalApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
  }
}

interface SessionState {
  session: AuthSession | null;
  setSession: (session: AuthSession | null) => void;
}

/**
 * An API client for one signed-in panel (admin or partner). Each panel has its
 * own stored session and its own refresh cookie (`?scope=`), so a customer,
 * a partner and a staff member can be signed in side by side.
 */
export function createPortalClient(scope: "admin" | "partner", storageKey: string) {
  const useSession = create<SessionState>()(persist((set) => ({ session: null, setSession: (session) => set({ session }) }), { name: storageKey, storage: createJSONStorage(() => localStorage) }));

  let refreshing: Promise<AuthSession | null> | null = null;
  const refresh = () => {
    refreshing ??= fetch(`${API_URL}/api/v1/auth/refresh?scope=${scope}`, { method: "POST", credentials: "include" })
      .then(async (response) => (response.ok ? ((await response.json()) as AuthSession) : null))
      .catch(() => null)
      .then((session) => {
        useSession.getState().setSession(session);
        refreshing = null;
        return session;
      });
    return refreshing;
  };

  const raw = async (path: string, init: RequestInit = {}, retried = false): Promise<Response> => {
    const token = useSession.getState().session?.accessToken;
    const response = await fetch(`${API_URL}/api/v1${path}`, { ...init, credentials: "include", headers: { ...(init.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers } });
    if (response.status === 401 && !retried && !path.startsWith("/auth/")) {
      if (await refresh()) return raw(path, init, true);
    }
    if (!response.ok) {
      const problem = (await response.json().catch(() => ({}))) as { message?: string; code?: string };
      throw new PortalApiError(problem.message ?? `Request failed (${response.status})`, response.status, problem.code);
    }
    return response;
  };

  const api = async <T,>(path: string, init?: { method?: string; body?: unknown }): Promise<T> => {
    const response = await raw(path, { method: init?.method ?? "GET", body: init?.body === undefined ? undefined : init.body instanceof FormData ? init.body : JSON.stringify(init.body) });
    return (response.status === 204 ? undefined : await response.json()) as T;
  };

  /** Downloads an authenticated file (CSV, XLSX, private document) and saves or opens it. */
  const download = async (path: string, fallbackName: string, open = false) => {
    const response = await raw(path);
    const url = URL.createObjectURL(await response.blob());
    if (open) window.open(url, "_blank", "noopener");
    else {
      const name = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? fallbackName;
      Object.assign(document.createElement("a"), { href: url, download: name }).click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  /** Signs in (or completes a sign-up) and stores the session. */
  const start = async (path: string, body: unknown) => {
    const response = await fetch(`${API_URL}/api/v1${path}`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new PortalApiError(result.message ?? "Sign-in failed", response.status, result.code);
    useSession.getState().setSession(result as AuthSession);
    return result as AuthSession;
  };

  const login = (email: string, password: string) => start(`/auth/login?scope=${scope}`, { email, password });

  const logout = async () => {
    await fetch(`${API_URL}/api/v1/auth/logout?scope=${scope}`, { method: "POST", credentials: "include" }).catch(() => undefined);
    useSession.getState().setSession(null);
  };

  return { useSession, api, download, login, logout, start };
}

export function qs(params: Record<string, string | number | boolean | undefined | null>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  const text = search.toString();
  return text ? `?${text}` : "";
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

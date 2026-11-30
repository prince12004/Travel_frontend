import { createHttpApi } from "@travel/api-client";
import { SERVER_API_URL } from "./config";
import { currentSession, useSession } from "./session";

/** One API client for every page. All content and data come from the API server (and its database). */
export const api = createHttpApi({ baseUrl: SERVER_API_URL, getSession: currentSession, onSession: (session) => useSession.getState().setSession(session) });

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

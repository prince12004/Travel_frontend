/**
 * Website configuration, from apps/web/.env.local (see .env.example).
 * NEXT_PUBLIC_* values are built into the browser bundle, so they must never hold secrets.
 */
function required(name: string, value: string | undefined) {
  if (!value) throw new Error(`${name} is not set. Copy apps/web/.env.example to apps/web/.env.local and fill it in.`);
  return value.replace(/\/$/, "");
}

/** Base URL of the API server, e.g. https://api.example.com */
export const API_URL = required("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL);

/**
 * Where the website's own server reaches the API (server-side rendering and
 * revalidation), e.g. http://127.0.0.1:4000 when both run on one machine.
 * Optional, server-only (never sent to browsers); defaults to API_URL.
 */
export const SERVER_API_URL = typeof window === "undefined" ? (process.env.API_INTERNAL_URL || API_URL).replace(/\/$/, "") : API_URL;

/** Public address of this website, e.g. https://www.example.com (canonical links, sitemap, social cards). */
export const SITE_URL = required("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL);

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

/** Public address of this website, e.g. https://www.example.com (canonical links, sitemap, social cards). */
export const SITE_URL = required("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL);

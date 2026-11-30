import type { SeoMeta } from "@travel/types";
import type { Metadata } from "next";
import { SITE_URL } from "./config";

export const siteUrl = SITE_URL;
/** Site-relative paths become absolute; full URLs (uploaded images) pass through. */
export const absoluteUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`);

/**
 * Page <head> metadata. `seo` (from Admin) overrides the page's own title,
 * description and image, and adds keywords, a canonical URL and robots rules.
 */
export function pageMetadata({ title: ownTitle, description: ownDescription, path, image: ownImage, noindex, seo }: { title: string; description: string; path: string; image?: string; noindex?: boolean; seo?: SeoMeta }): Metadata {
  const title = seo?.title || ownTitle;
  const description = seo?.description || ownDescription;
  const image = seo?.image || ownImage;
  const hide = noindex || seo?.noindex;
  const canonical = seo?.canonical || absoluteUrl(path);
  return {
    title,
    description,
    keywords: seo?.keywords,
    alternates: { canonical },
    openGraph: { title, description, url: absoluteUrl(path), type: "website", images: image ? [{ url: absoluteUrl(image) }] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [absoluteUrl(image)] : undefined },
    robots: hide || seo?.nofollow ? { index: !hide, follow: !seo?.nofollow } : undefined,
  };
}

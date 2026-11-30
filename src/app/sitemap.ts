import type { MetadataRoute } from "next";
import { api } from "@/lib/api";
import { absoluteUrl } from "@/lib/seo";

const staticPaths = ["/", "/flights", "/hotels", "/villas", "/resorts", "/holidays", "/international-holidays", "/domestic-holidays", "/group-tours", "/honeymoon-packages", "/custom-holiday-package", "/visa", "/forex", "/travel-insurance", "/offers", "/blogs", "/faqs", "/destinations", "/contact-us"];
/** Content pages; listed only once they exist in Admin → Pages. */
const cmsPages = ["about-us", "privacy-policy", "terms-and-conditions", "cancellation-policy", "refund-policy", "cookie-policy"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [destinations, packages, properties, posts, categories, packageCategories, pages] = await Promise.all([api.destinations.list(), api.packages.list(), api.properties.list(), api.blogs.list(), api.blogs.categories(), api.catalog.categories("package"), Promise.all(cmsPages.map((slug) => api.cms.page(slug)))]);
  const entry = (path: string, priority = 0.6): MetadataRoute.Sitemap[number] => ({ url: absoluteUrl(path), changeFrequency: "weekly", priority });
  return [
    ...staticPaths.map((path) => entry(path, path === "/" ? 1 : 0.8)),
    ...destinations.flatMap((item) => [entry(`/destinations/${item.slug}`, 0.7), entry(`/holidays/${item.slug}`, 0.7)]),
    ...packages.map((item) => entry(`/packages/${item.slug}`, 0.8)),
    ...properties.map((item) => entry(`/${item.type}s/${item.slug}`, 0.7)),
    ...posts.map((item) => entry(`/blogs/${item.slug}`, 0.5)),
    ...categories.map((item) => entry(`/blogs/category/${item.slug}`, 0.4)),
    ...packageCategories.flatMap((main) => [main, ...main.children]).filter((item) => !item.seoNoindex).map((item) => entry(`/holidays/category/${item.slug}`, 0.7)),
    ...pages.filter((page) => !!page).map((page) => entry(`/${page!.slug}`, 0.4)),
  ];
}

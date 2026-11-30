import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/my-account", "/booking", "/login", "/register", "/forgot-password", "/reset-password", "/verify-otp", "/custom-holiday-package/quote", "/admin", "/agent", "/vendor", "/partner", "/api"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}

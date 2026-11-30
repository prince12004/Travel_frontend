import type { NextConfig } from "next";

// Images uploaded through Admin are served by the API.
const api = new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000");

const nextConfig: NextConfig = {
  transpilePackages: ["@travel/api-client", "@travel/pricing", "@travel/types", "@travel/validations"],
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 828, 1080, 1280, 1600, 1920, 2400],
    remotePatterns: [{ protocol: api.protocol.replace(":", "") as "http" | "https", hostname: api.hostname, port: api.port, pathname: "/uploads/**" }],
  },
};

export default nextConfig;

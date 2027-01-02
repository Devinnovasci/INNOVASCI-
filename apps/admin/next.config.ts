import type { NextConfig } from "next";
import { ADMIN_BASE_PATH } from "./lib/base-path";

const nextConfig: NextConfig = {
  // The sandbox preview host reaches the dev server as 127.0.0.1 instead of
  // localhost; without this Next logs a cross-origin warning on every page.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  basePath: ADMIN_BASE_PATH,
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@innovasci/ui", "@innovasci/db"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
};

export default nextConfig;

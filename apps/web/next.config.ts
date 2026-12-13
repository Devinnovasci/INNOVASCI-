import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@innovasci/ui", "@innovasci/db"],
  images: { dangerouslyAllowSVG: true },
  async redirects() {
    return [
      { source: "/smart-agriculture-food-safety", destination: "/technology/smart-agriculture-food-safety", permanent: true },
      { source: "/smart-agriculture-food-safety/:path*", destination: "/technology/smart-agriculture-food-safety/:path*", permanent: true },
      { source: "/ai-scientific-technologies", destination: "/technology/ai-scientific-technologies", permanent: true },
      { source: "/ai-scientific-technologies/:path*", destination: "/technology/ai-scientific-technologies/:path*", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

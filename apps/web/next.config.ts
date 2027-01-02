import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

function supabaseImagePatterns() {
  const patterns: Array<{ protocol: "http" | "https"; hostname: string; port?: string; pathname: string }> = [
    { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
  ];
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (raw) {
    try {
      const url = new URL(raw);
      patterns.push({
        protocol: url.protocol === "http:" ? "http" : "https",
        hostname: url.hostname,
        port: url.port,
        pathname: "/storage/v1/object/public/**",
      });
    } catch {
      // A malformed URL is reported by the Supabase client at runtime.
    }
  }
  return patterns;
}

const nextConfig: NextConfig = {
  // The sandbox preview host reaches the dev server as 127.0.0.1 instead of
  // localhost; without this Next logs a cross-origin warning on every page.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // Public pages are revalidated on a 300s window, so the client may reuse a
    // rendered route for a minute before asking the server again. Without this
    // every back/forward gesture re-requests a page that has not changed.
    staleTimes: { dynamic: 60, static: 300 },
  },
  transpilePackages: ["@innovasci/ui", "@innovasci/db"],
  images: { dangerouslyAllowSVG: true, remotePatterns: supabaseImagePatterns() },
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

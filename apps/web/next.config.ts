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
  reactStrictMode: true,
  poweredByHeader: false,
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

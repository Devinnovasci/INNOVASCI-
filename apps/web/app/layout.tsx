import type { Metadata, Viewport } from "next";
import { FormPending } from "@innovasci/ui/client/form-pending";
import { PrefetchOnIntent } from "@innovasci/ui/client/prefetch-on-intent";
import { RouteAnnouncer } from "@innovasci/ui/client/route-announcer";
import { RouteProgress } from "@innovasci/ui/client/route-progress";
import "./globals.css";
import { fontSans } from "./fonts";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getAboutMenu } from "@/lib/about";
import { getBranchMenu } from "@/lib/branches";
import { getBenchmarkMenu } from "@/lib/benchmarks";
import { getPipelineMenu, getPlatformMenu } from "@/lib/data";
import { getMediaCategories } from "@/lib/media";
import { getFooterData, getNavItems } from "@/lib/home";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Scientific platforms`,
    template: `%s — ${SITE_NAME}`,
  },
  description:
    "INNOVASCI: published scientific platforms, pipelines and research programs.",
  applicationName: SITE_NAME,
  icons: { icon: "/brand/innovasci-favicon.svg" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description:
      "INNOVASCI: published scientific platforms, pipelines and research programs.",
    images: ["/brand/innovasci-icon.svg"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#102A72",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [menu, pipelineMenu, branchMenu, mediaMenu, aboutMenu, benchmarkMenu, navItems, footer] = await Promise.all([
    getPlatformMenu(),
    getPipelineMenu(),
    getBranchMenu(),
    getMediaCategories(true),
    getAboutMenu(),
    getBenchmarkMenu(),
    getNavItems(),
    getFooterData(),
  ]);

  return (
    <html lang="en" className={fontSans.variable}>
      <body className="flex min-h-screen flex-col">
        <RouteProgress />
        <RouteAnnouncer />
        <FormPending />
        <PrefetchOnIntent />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-brand-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <SiteHeader navItems={navItems} categories={menu} pipelineMenu={pipelineMenu} branchMenu={branchMenu} mediaMenu={mediaMenu} aboutMenu={aboutMenu} benchmarkMenu={benchmarkMenu} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter categories={menu} groups={footer.groups} navItems={navItems} />
      </body>
    </html>
  );
}

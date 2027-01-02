import type { Metadata, Viewport } from "next";
import { RouteAnnouncer } from "@innovasci/ui/client/route-announcer";
import "./globals.css";
import { fontSans } from "./fonts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "InnovaSci CPMS", template: "%s · InnovaSci CPMS" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#102A72",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontSans.variable}>
      <body>
        <RouteAnnouncer />
        {children}
      </body>
    </html>
  );
}

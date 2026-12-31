import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "./globals.css";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Providers } from "@/components/providers";
import { manifest } from "@/lib/manifest";

export const metadata: Metadata = {
  title: {
    default: "Learning Hub",
    template: "%s | Learning Hub",
  },
  description:
    "Solution Architect learning path — notes, guides and progress tracking",
  manifest: "/manifest.json",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Providers>
          <SiteHeader collections={manifest.collections} />
          <div className="mx-auto w-full max-w-7xl px-3 sm:px-4">{children}</div>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}

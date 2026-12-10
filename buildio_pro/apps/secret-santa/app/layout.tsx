import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import { SnowfallBackground } from "@workspace/ui/components/snowfall";
import { Toaster } from "@workspace/ui/components/sonner";
import type { Metadata } from "next";
import { Shantell_Sans } from "next/font/google";
import Image from "next/image";
import { Suspense } from "react";

import { Greenery } from "@/components/atoms/festive-art";
import { LegalLinks } from "@/components/legal-links";
import { Navbar } from "@/components/navbar";
import { Providers } from "@/components/providers";
import { ConvexAuthNextjsServerProvider } from "@/lib/convex-auth";
import { snowfallOptions } from "@/lib/snowfall";

import "./globals.css";

const shantellSans = Shantell_Sans({
  variable: "--font-cozy",
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  display: "swap",
});

const title = "Secret Santa";
const description =
  "Organize gift exchanges with friends, family, and teams using shared wishlists, random draws, and private Santa chat.";

export const metadata: Metadata = {
  metadataBase: new URL("https://secret-santa.buildio.pro"),
  applicationName: "Secret Santa",
  title,
  description,
  manifest: "/manifest.json",
  openGraph: {
    title,
    description,
    siteName: "Secret Santa",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/social-preview.png",
        width: 1200,
        height: 630,
        alt: "Secret Santa",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/social-preview.png"],
  },
  appleWebApp: {
    title,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={shantellSans.variable} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Suspense>
          <ConvexAuthNextjsServerProvider>
            <Providers>
              <main className="santa-shell min-h-screen bg-secondary">
                <div className="p-2 md:p-4">
                  <section className="relative isolate min-h-[calc(100svh-3rem)] rounded-2xl border border-border bg-background p-2 pb-[max(8rem,30vw)] shadow-sm sm:min-h-[calc(100svh-5rem)] md:rounded-3xl md:px-4 md:pt-5">
                    <SnowfallBackground
                      {...snowfallOptions}
                      className="santa-snowfall rounded-[inherit]"
                    />
                    <Navbar />
                    {children}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[max(8rem,30vw)] rounded-b-[inherit]"
                    >
                      <Image
                        src="/images/pine-forest-border-v2.png"
                        alt=""
                        width={1344}
                        height={756}
                        sizes="100vw"
                        className="absolute inset-x-0 bottom-0 h-auto w-full rounded-b-[inherit]"
                      />
                    </div>
                  </section>
                </div>
              </main>
              <div className="santa-shell bg-secondary px-2 pb-4 md:px-4 md:pb-8">
                <div className="relative rounded-2xl border border-border bg-background py-5 shadow-sm md:rounded-3xl">
                  <Greenery className="pointer-events-none mx-auto mb-2 h-14 w-28 opacity-80" />
                  <MoreAppsFooter current="secret-santa">
                    <div className="mt-6">
                      <LegalLinks />
                      <p className="mt-4 px-4 text-center text-xs text-muted-foreground">
                        <a
                          className="underline underline-offset-2"
                          href="https://commons.wikimedia.org/wiki/File:Jingle_Bells_(Calm)_(ISRC_USUAN1100188).mp3"
                        >
                          Jingle Bells (Calm)
                        </a>{" "}
                        by Kevin MacLeod (Incompetech),{" "}
                        <a
                          className="underline underline-offset-2"
                          href="https://creativecommons.org/licenses/by/3.0/"
                        >
                          CC BY 3.0
                        </a>
                        . Volume adjusted and re-encoded.
                      </p>
                    </div>
                  </MoreAppsFooter>
                </div>
              </div>
              <Toaster position="top-center" />
            </Providers>
          </ConvexAuthNextjsServerProvider>
        </Suspense>
      </body>
    </html>
  );
}

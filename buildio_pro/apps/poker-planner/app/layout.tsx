import { Toaster } from "@workspace/ui/components/sonner";
import type { Metadata } from "next";
import { Ubuntu } from "next/font/google";
import Image from "next/image";

import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { Providers } from "@/components/providers";

import "./globals.css";

const ubuntu = Ubuntu({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-ubuntu",
});

const title = "Poker Planner";
const description =
  "Estimate stories together with realtime planning poker. Create a room, invite your team, and reveal votes when everyone is ready.";

export const metadata: Metadata = {
  metadataBase: new URL("https://poker-planner.buildio.pro"),
  applicationName: "Poker Planner",
  title,
  description,
  manifest: "/manifest.json",
  openGraph: {
    title,
    description,
    siteName: "Poker Planner",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/social-preview.png",
        width: 1200,
        height: 630,
        alt: "Poker Planner",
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
    <html lang="en" className={ubuntu.variable} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Providers>
          <main className="poker-page-frame min-h-screen">
            <div className="p-2 md:p-4">
              <section className="poker-page-surface relative isolate min-h-[calc(100svh-3rem)] rounded-2xl border p-2 pb-[max(6rem,37vw)] shadow-sm sm:min-h-[calc(100svh-5rem)] md:rounded-3xl md:px-4 md:pt-5">
                <Navbar />
                {children}
                <div
                  aria-hidden="true"
                  className="poker-table-bottom pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden rounded-b-[inherit]"
                >
                  <Image
                    src="/images/poker-table-border.webp"
                    alt=""
                    width={1448}
                    height={672}
                    sizes="(min-width: 768px) calc(100vw - 34px), calc(100vw - 18px)"
                  />
                </div>
              </section>
            </div>
          </main>
          <div className="poker-footer-frame px-2 pb-4 md:px-4 md:pb-8">
            <div className="poker-footer-surface rounded-2xl border shadow-sm md:rounded-3xl">
              <Footer />
            </div>
          </div>
          <Toaster position="top-center" />
        </Providers>
      </body>
    </html>
  );
}

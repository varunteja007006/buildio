import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

const title = "Truth or Dare — A little spin. A good story.";
const description =
  "Gather around, spin the bottle, and follow its direction. A free bottle spinner for any group size, with no player setup.";

export const metadata: Metadata = {
  metadataBase: new URL("https://buildio-truth-or-dare.netlify.app"),
  title,
  description,
  applicationName: "Truth or Dare",
  openGraph: {
    title,
    description,
    type: "website",
    images: ["/social-preview.png"],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/social-preview.png"],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

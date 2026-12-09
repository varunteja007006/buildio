import { AppLegalLinks } from "@workspace/ui/components/app-legal-links";
import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Eggsy | Buildio",
  description:
    "Track your egg count with Eggsy: create a grid, mark eggs as used, and save progress on your device.",
  alternates: { canonical: "/eggsy" },
};

export default function Page() {
  return (
    <>
      <main className="buildio-legal-page">
        <Link href="/">← Buildio home</Link>
        <header>
          <p className="buildio-legal-eyebrow">Buildio · Android</p>
          <h1>Eggsy</h1>
          <p>
            A simple egg tracker for your kitchen. Create a grid, tap eggs as
            you use them, and reset the count when you restock.
          </p>
        </header>
        <section>
          <h2>Your progress stays on your device</h2>
          <p>
            Eggsy saves your egg grid locally so you can return to it later. It
            also connects to Convex to read task text. The current app does not
            require an account or offer Google sign-in.
          </p>
          <p>
            <a
              href="https://github.com/varunteja007006/buildio/tree/main/buildio_pro/apps/eggsy"
              target="_blank"
              rel="noopener noreferrer"
            >
              View Eggsy source and installation instructions
            </a>
          </p>
        </section>
        <AppLegalLinks basePath="/eggsy" />
      </main>
      <MoreAppsFooter current="web" />
    </>
  );
}

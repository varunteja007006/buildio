import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Terms | Truth or Dare" };

export default function TermsPage() {
  return (
    <main className="legal-page">
      <Link href="/">← Back to the bottle</Link>
      <h1>Terms and conditions</h1>
      <p>Effective 11 December 2026 · Truth or Dare by Buildio.pro</p>
      <h2>Play on your terms</h2>
      <p>
        Truth or Dare is a free bottle spinner for entertainment. Participation
        is voluntary, and anyone can stop playing at any time.
      </p>
      <h2>Game availability</h2>
      <p>
        This app is provided as available. The bottle stops at a random
        direction. Your group decides who its neck points toward; the app does
        not identify people or require a player list. Any number of people can
        gather around the screen. Refreshing clears the round counter.
      </p>
      <h2>Contact</h2>
      <p>
        Questions or feedback? Email{" "}
        <a href="mailto:varunteja007006@gmail.com">varunteja007006@gmail.com</a>
        . These terms may change as the app develops.
      </p>
      <nav className="legal-nav">
        <Link href="/">Play</Link>
        <Link href="/privacy-policy">Privacy policy</Link>
      </nav>
    </main>
  );
}

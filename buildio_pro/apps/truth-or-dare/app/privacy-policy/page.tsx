import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy | Truth or Dare" };

export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <Link href="/">← Back to the bottle</Link>
      <h1>Privacy policy</h1>
      <p>Effective 11 December 2026 · Truth or Dare by Buildio.pro</p>
      <h2>Your game stays in this tab</h2>
      <p>
        The bottle’s direction and round number are held in your browser’s
        memory while this page is open. The app does not upload game
        information, create accounts, or save game state in cookies or browser
        storage. Reloading or closing the page clears the game.
      </p>
      <h2>Hosting and external links</h2>
      <p>
        Netlify delivers this website and may process technical request
        information such as IP addresses, browser details, and request logs.
        More Apps links open other websites that have their own privacy
        practices. Sharing copies the website address; it does not include
        current game information.
      </p>
      <h2>Information you choose to share</h2>
      <p>
        People around your screen can see the bottle and its stopping angle.
        There are no player profiles or names to enter, and any group size can
        use the spinner. The app does not ask for personal information.
      </p>
      <h2>Contact</h2>
      <p>
        For privacy questions, email{" "}
        <a href="mailto:varunteja007006@gmail.com">varunteja007006@gmail.com</a>
        . If you contact us, we use the information you send to respond to your
        request. This policy may change as the app evolves.
      </p>
      <nav className="legal-nav">
        <Link href="/">Play</Link>
        <Link href="/terms-and-conditions">Terms and conditions</Link>
      </nav>
    </main>
  );
}

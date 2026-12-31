import type { Metadata } from "next";

import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy for Learning Hub, a Buildio app.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="31 December 2026">
      <section>
        <h2>About Learning Hub</h2>
        <p>
          Learning Hub hosts reading notes for the Solution Architect learning
          path with optional progress tracking. It is maintained by Varun Teja
          as part of Buildio.
        </p>
      </section>
      <section>
        <h2>What we collect</h2>
        <p>
          The learning content itself needs no account and stores nothing about
          you. If you choose to sign in, we use Google sign-in and receive your
          account identifier, name, email address and profile picture to create
          or link your account. We do not request Gmail, Drive, contacts, or
          calendar access.
        </p>
      </section>
      <section>
        <h2>Progress data</h2>
        <p>
          When you are signed in, Learning Hub stores your reading progress in
          Convex: for each module you open, a row with the module id, whether it
          is in progress or completed, and timestamps (opened, updated,
          completed). Progress is scoped to your account and is visible only to
          you. You can delete all of it at any time with the Reset progress
          control on the dashboard.
        </p>
      </section>
      <section>
        <h2>Storage and sessions</h2>
        <p>
          Authentication keeps a session in your browser storage so you stay
          signed in. Clearing your browser storage signs you out but does not
          delete your progress; sign in again with the same Google account to
          restore it.
        </p>
      </section>
      <section>
        <h2>Service providers</h2>
        <p>
          The site is hosted on Netlify; authentication, session data and
          progress rows are processed by Convex; sign-in is handled by Google.
          These providers process data under their own policies. We do not sell
          your data or use it for advertising, and we run no advertising or
          analytics integration in this app.
        </p>
      </section>
    </LegalPage>
  );
}

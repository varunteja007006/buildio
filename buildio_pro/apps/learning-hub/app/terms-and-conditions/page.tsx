import type { Metadata } from "next";

import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Terms and Conditions for Learning Hub, a Buildio app.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms and Conditions" updated="31 December 2026">
      <section>
        <h2>Using Learning Hub</h2>
        <p>
          Learning Hub provides study notes for the Solution Architect learning
          path for personal, non-commercial use. The notes are provided as-is;
          accuracy and completeness are not guaranteed, and the material does
          not constitute professional advice.
        </p>
      </section>
      <section>
        <h2>Accounts and progress</h2>
        <p>
          Reading is possible without an account. If you sign in with Google to
          track progress, you are responsible for your Google account. Progress
          rows (module ids and timestamps) are stored in Convex under your
          account and can be reset at any time from the dashboard.
        </p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <p>
          Do not attempt to disrupt the service, access other people&apos;s
          progress data, or scrape the site in a way that degrades it for other
          readers. Content may not be republished or resold as your own
          material.
        </p>
      </section>
      <section>
        <h2>Changes and availability</h2>
        <p>
          Content, features and these terms may change at any time; material
          changes will update the date above. The service is provided without
          warranty of availability, and we may discontinue it or any part of it
          at our discretion.
        </p>
      </section>
    </LegalPage>
  );
}

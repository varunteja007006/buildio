import type { Metadata } from "next";

import { PolicyPage } from "@/components/organisms/policy-page";

export const metadata: Metadata = { title: "Privacy — Floorly" };

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy at Floorly">
      <section>
        <h2>Accounts and office activity</h2>
        <p>
          Connected offices use Convex for authentication, memberships, display
          names, avatar colors, positions, presence, and chat. Google sign-in
          shares account identifiers and profile information with the
          authentication service. Username/password authentication is also
          available as a separate account.
        </p>
      </section>
      <section>
        <h2>What colleagues can see</h2>
        <p>
          Office members can see the office name, invite code, online
          colleagues, avatar positions, and shared messages. Any signed-in
          person with the invite code can join while capacity permits. Share
          codes only with people you intend to invite.
        </p>
      </section>
      <section>
        <h2>Microphone audio</h2>
        <p>
          Your microphone is requested when you choose Join voice. LiveKit
          transports published audio. Floorly does not implement call recording.
          Proximity controls the standard interface&apos;s playback; office
          areas are shared and are not private audio rooms. Leave voice to
          disconnect your microphone.
        </p>
      </section>
      <section>
        <h2>Retention and browser storage</h2>
        <p>
          Chat retains up to 100 messages per office and shows the most recent
          50. Active office sessions expire after approximately 45 seconds
          without updates. Account and membership records remain until removed
          by the operator. Authentication uses browser storage to keep you
          signed in. The local preview does not create a cloud office or connect
          a microphone.
        </p>
      </section>
      <section>
        <h2>Service providers</h2>
        <p>
          A hosted installation uses its frontend host, Convex, Google when
          selected, and LiveKit for their respective functions. Those services
          may process connection information and operational logs under their
          own policies. This version adds no advertising or analytics
          integration.
        </p>
      </section>
    </PolicyPage>
  );
}

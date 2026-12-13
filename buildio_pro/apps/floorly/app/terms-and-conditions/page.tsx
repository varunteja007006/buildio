import type { Metadata } from "next";

import { PolicyPage } from "@/components/organisms/policy-page";

export const metadata: Metadata = { title: "Terms — Floorly" };

export default function TermsPage() {
  return (
    <PolicyPage title="Using Floorly">
      <section>
        <h2>A shared workspace</h2>
        <p>
          Floorly is an early virtual-office application for colleagues to meet
          and communicate. Use your own account, invite people with permission,
          and treat other participants respectfully. Do not impersonate
          colleagues, harass people, or attempt to access offices without
          authorization.
        </p>
      </section>
      <section>
        <h2>Invitations and conversations</h2>
        <p>
          Office invite codes allow signed-in people to join. Keep them within
          your intended group. Shared chat and voice areas are for office
          members; proximity playback does not make a conversation private.
          Obtain participants&apos; permission before recording or
          redistributing their conversations with other software.
        </p>
      </section>
      <section>
        <h2>Early-version limits</h2>
        <p>
          Service availability depends on the installation and its providers,
          including free usage limits. Connections and messages can be
          interrupted. Do not use Floorly as the only place to store important
          information or as an emergency communication service. Video, screen
          sharing, and self-service password recovery are not included in this
          version.
        </p>
      </section>
      <section>
        <h2>Your information</h2>
        <p>
          You remain responsible for the messages and information you share.
          Avoid posting confidential information in shared office chat. Contact
          the operator for account, membership, or stored-data requests.
        </p>
      </section>
    </PolicyPage>
  );
}

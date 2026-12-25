import {
  LEGAL_APPS,
  type LegalApp,
  type LegalAppId,
} from "@workspace/ui/lib/legal-apps";

import { AppLegalLinks } from "./app-legal-links";

import "./app-legal.css";

export function AppLegalPage({
  appId,
  document,
  homePath = "/",
  showLinks = true,
}: {
  appId: LegalAppId;
  document: "privacy" | "terms";
  homePath?: string;
  /** Set false when the layout already renders AppLegalLinks (e.g. a shared footer). */
  showLinks?: boolean;
}) {
  const app: LegalApp = LEGAL_APPS[appId];
  const effectiveDate =
    document === "privacy" && app.privacyEffectiveDate
      ? app.privacyEffectiveDate
      : "9 December 2026";
  const title =
    document === "privacy" ? "Privacy Policy" : "Terms and Conditions";

  return (
    <article className="buildio-legal-page">
      <header>
        <a href={homePath}>← {app.name} home</a>
        <p className="buildio-legal-eyebrow">{app.name} · Buildio</p>
        <h1>{title}</h1>
        <p>Effective date: {effectiveDate}</p>
      </header>
      <section>
        <h2>About {app.name}</h2>
        <p>{app.purpose} It is maintained by Varun Teja.</p>
      </section>
      {document === "privacy" ? (
        <>
          <section>
            <h2>Information we access and use</h2>
            <p>{app.data}</p>
          </section>
          <section>
            <h2>Storage and sign-in</h2>
            <p>{app.storage}</p>
          </section>
          {app.google && (
            <section>
              <h2>Google sign-in and Google user data</h2>
              <p>
                If you choose Google sign-in, we request the basic identity
                scopes openid, email, and profile. Google supplies your account
                identifier, email address and verification status, and, when
                available, your name and profile picture. We use these fields to
                create or link your account, display your profile, and maintain
                authenticated access.
              </p>
              <p>
                {app.google === "games"
                  ? "Poker Planner, Scribble, Billezy and Secret Santa share a Convex authentication service. It stores the Google account link, profile name and session data. Each app keeps its own browser session. "
                  : "Account links, profile fields, sessions, and OAuth tokens returned by Google are stored by the authentication service in the app database. "}
                {appId === "expense-tracker" &&
                  "Expense Tracker requests offline access, which can include a refresh token. "}
                We do not request Gmail, Drive, contacts, or calendar access.
                Signing in does not import those records.
              </p>
              <p>
                Google identity data is not sold, used for targeted advertising,
                or used to train generalized AI models. It is shared only as
                needed with authentication, email, database, and hosting
                providers to operate and secure your account, or when legally
                required. Our use of information received from Google APIs
                follows the{" "}
                <a href="https://developers.google.com/terms/api-services-user-data-policy">
                  Google API Services User Data Policy
                </a>
                , including its Limited Use requirements where applicable.
              </p>
              <p>
                Revoke access in your{" "}
                <a href="https://myaccount.google.com/connections">
                  Google Account connections
                </a>
                . Revoking access does not delete existing app records. Use the
                removal request instructions below for account and stored data
                deletion, including retained Google profile data and tokens.
              </p>
            </section>
          )}
          <section>
            <h2>Visibility and sharing</h2>
            <p>{app.sharing}</p>
          </section>
          <section>
            <h2>Service providers</h2>
            <p>{app.services}</p>
            <p>
              Providers may process IP addresses, browser/device details,
              request times, and error logs to deliver and secure their
              services. External links follow the destination service&apos;s own
              privacy policy.
            </p>
          </section>
          <section>
            <h2>Retention and deletion</h2>
            <p>{app.retention}</p>
            <p>
              Use available delete controls or email us to request access,
              correction, or removal. Identify the app and the records
              concerned; do not send passwords, OAuth tokens, or full financial
              statements. We may need to verify your authority before acting.
              Some records may remain in backups or where needed for security or
              legal obligations; ask us about the limits for your request.
            </p>
          </section>
          <section>
            <h2>Your choices and security</h2>
            <p>
              You can stop using the app, clear local site/app storage, and
              decline optional features or permissions. Keep room links and
              account access private. We do not sell personal information or
              operate an advertising profile service. No online or device
              storage is guaranteed secure; avoid entering information that does
              not belong in this app.
            </p>
          </section>
        </>
      ) : (
        <>
          <section>
            <h2>Using the app</h2>
            <p>
              By using {app.name}, you agree to use it lawfully and only submit
              information you are authorized to use. You remain responsible for
              your account, device, access links, and the content you share.
            </p>
          </section>
          <section>
            <h2>App-specific responsibilities</h2>
            <p>{app.terms}</p>
          </section>
          <section>
            <h2>Acceptable use and your content</h2>
            <p>
              Do not harass others, impersonate people, share unlawful content,
              bypass access controls, or disrupt the service. You retain your
              rights in your content and permit the processing necessary to
              provide the features you use. Respect other people&apos;s privacy
              and intellectual property.
            </p>
          </section>
          <section>
            <h2>Availability, data, and external services</h2>
            <p>
              The app may change, be interrupted, or be discontinued. Keep
              independent copies of important information. Stored data may be
              removed under the app&apos;s retention practices. External
              services and linked websites have their own terms; we do not
              guarantee their availability or accuracy.
            </p>
          </section>
          <section>
            <h2>Limitations and applicable law</h2>
            <p>
              To the extent permitted by applicable law, the app is provided as
              available without a guarantee of uninterrupted service or
              error-free results. Buildio and its maintainer are not responsible
              for indirect or consequential losses arising from app use,
              participant conduct, or service interruptions. Nothing here limits
              rights or responsibilities that applicable law does not allow to
              be limited, including mandatory consumer protections.
            </p>
          </section>
          <section>
            <h2>Privacy</h2>
            <p>
              Read the{" "}
              <a href={`${homePath === "/" ? "" : homePath}/privacy-policy`}>
                Privacy Policy
              </a>{" "}
              for this app&apos;s data use, providers, visibility, and removal
              options.
            </p>
          </section>
        </>
      )}
      <section>
        <h2>Updates and contact</h2>
        <p>
          We may update this document as the app changes; the effective date
          identifies this version. For questions, support, or privacy requests,
          contact Varun Teja at{" "}
          <a href="mailto:varunteja007006@gmail.com">
            varunteja007006@gmail.com
          </a>
          .
        </p>
      </section>
      {showLinks && (
        <AppLegalLinks basePath={homePath === "/" ? "" : homePath} />
      )}
    </article>
  );
}

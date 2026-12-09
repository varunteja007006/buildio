---
model: gpt-6.1-sol
last-updated: 10-12-2026
user: varunteja
---

# App legal pages and Google branding

All apps now have privacy and terms content. Next.js apps expose public `/privacy-policy` and `/terms-and-conditions` routes. Dead Signal uses `/privacy-policy.html` and `/terms-and-conditions.html`. Eggsy has a public homepage at `https://buildio.pro/eggsy` with both documents below that path, linked from the native footer in the system browser. The shared app directory links to that homepage.

The implementation follows Secret Santa's public homepage and disclosure work in commits `f498dd3` and `ae62cfc`. Secret Santa's existing app-specific documents remain in place. Other apps use the shared renderer and individual disclosures in `packages/ui/src/lib/legal-apps.ts`. The More Apps footer adds local legal links. Cortex's root URL now explains the app publicly instead of redirecting to the protected dashboard.

## Current authentication and data differences

- Secret Santa, Expense Tracker, and Cortex implement Google sign-in. The latter two use Better Auth with basic identity scopes; Expense Tracker additionally requests offline access. Their policies describe identity fields, account/token storage, use, sharing, revocation, and removal requests. This change does not enable Google sign-in in other apps or add scopes.
- Book already had a public homepage. Its workspace currently uses shared collections; the homepage and policy disclose this instead of promising per-user privacy. Email/password backend authentication exists, but Google is not configured.
- E2E PMS uses a shared demo account and can send microphone audio, transcripts, and commands to configured speech/AI providers. Expense Tracker sends statement content for requested AI extraction. Cortex sends document content/prompts to configured AI providers and connectors.
- Eggsy saves the egg grid in AsyncStorage and reads backend task text. Housie's caller saves browser game state. Meal Card Finder sends directory queries upstream. Portfolio and Dead Signal do not implement Google sign-in.

## Publish and configure Google

The configured Netlify sites are Buildio, Portfolio, Poker Planner, Housie, Scribble, Secret Santa, Billezy, E2E PMS, Meal Card Finder, and Dead Signal. Book, Cortex, and Expense Tracker have no mapping in `scripts/deploy-netlify.sh`; their directory entries still point to source. They need a production hosting origin and service configuration before their new local routes can be submitted to Google.

Eggsy's production environment file is also absent locally. Its public documents can be deployed with Buildio, but distributing the new native footer needs a configured production build. Do not run its `prod` build script merely for these links: that script also deploys Convex. A frontend-only release should reuse the existing production backend once its configuration is supplied.

1. Publish the changed frontend sites using each `pnpm deploy:<app> --dry-run`, followed by `pnpm deploy:<app>`. No backend deployment is required for this change. Secret Santa's legal content is unchanged, but its shared directory now links to Eggsy's public homepage, so republish its frontend from the committed release source too.
2. Check each public homepage and policy while signed out. Use `node scripts/check-legal-pages.mjs <app> <origin>` for a repeatable HTTP/link/disclosure check. Use the same check for `web` to include Eggsy's hosted pages. Rebuild/distribute Eggsy to ship its new footer links; the public documents are released with Buildio.
3. In the relevant Google Cloud project's Auth Platform → Branding, match the visible app name, support email, logo, public homepage, privacy URL, and terms URL. Use the deployed app's own origin for web policy URLs. For Eggsy, use the `/eggsy` homepage and its policy URLs on `buildio.pro` if Google sign-in is introduced later.
4. Verify every required domain with a Google account that has access to the OAuth project. The existing Secret Santa notes record `buildio.pro` as verified; do not remove its DNS TXT record. For apps currently using `netlify.app` URLs, confirm the site's domain-verification setup or configure a domain you control before submission. Do not claim ownership of Netlify's shared parent domain.
5. Check Data Access against the scopes actually configured. Do not add Gmail, Drive, contacts, or calendar scopes merely for verification. Match authorized origins and callbacks to the app's deployed authentication service; this task does not change callback configuration.
6. Request branding verification, address any reported findings, and publish verified branding when Google permits it. Existing reviews may need cancelling before changing branding. Legal pages support the submission; Google decides verification approval.

## Validation

All 12 Next.js workspace production builds passed. Eggsy typecheck/lint, web typecheck, and focused lint checks for changed Next.js/shared files passed. The HTTP smoke checker passed all 42 checks against local production servers (12 Next.js apps, Eggsy's three hosted pages, and Dead Signal's static site). Checks require public HTTP 200 responses, legal navigation, document headings/contact information, and Google identity/token/revocation disclosures for Expense Tracker and Cortex. No database or authentication behavior changed.

## Release status — 10 December 2026

Published the nine affected configured sites: Buildio, Portfolio, Poker Planner, Housie, Scribble, Billezy, E2E PMS, Meal Card Finder, and Dead Signal. Secret Santa's existing legal pages and updated shared Eggsy homepage link were also verified live. Final checks passed all 33 public homepage/legal-page requests across the ten hosted apps, including Eggsy's three public pages. All production deployments report `ready`; hosted builds remain stopped on Git-linked sites. No backend deployment was needed.

The user explicitly chose to skip Book, Cortex, Expense Tracker, and Eggsy's native production build while their production setup is unavailable. Their source changes are committed; the deployment matrix and skip policy are recorded in `AGENTS.md`. Eggsy's public documents are live on Buildio. Google console branding settings were not changed; use the setup steps above when submitting an app for verification.

The release also fixed two existing CLI/build issues: Turbo now preserves and hashes Netlify's standalone-build flag, and static uploads omit the unsupported `--context` argument with `--no-build`. The smoke checker recognizes Netlify's rewritten static HTML links. Game policies distinguish cleanup of estimation/chat/drawing data from longer-lived room and guest records.

## References

- [Google brand verification requirements](https://developers.google.com/identity/verification/authentication-verification)
- [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy)
- [Secret Santa verification notes](../../apps/secret-santa/docs/knowledge-base/google-brand-verification-08-12-2026.md)

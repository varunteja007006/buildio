---
model: gpt-6.1-sol
last-updated: 11-12-2026
user: varun
---

# Truth or Dare launch

The initial player-registration flow described below was replaced by [the direction-only update](bottle-direction-11-12-2026.md): any group size, no player setup, and a bottle that stops at any angle. This file records the initial release.

User request: build and deploy a Truth or Dare app where visitors spin a bottle, and suggest additional features.

- [x] Create a separate Next.js app using existing workspace catalogs; no new dependency versions.
- [x] Implement a bottle that selects and points to one of 2–10 editable players.
- [x] Add Friends, Family, and Date Night packs with 90 non-repeating prompts.
- [x] Add optional 30-second dare timer, completed-turn counts, repeat prevention, unlimited skips, and reset.
- [x] Include shared More Apps footer, privacy and terms, branded favicon and social image.
- [x] Pass logic tests, lint, typecheck, and production build.
- [x] Exercise desktop, mobile, keyboard, timer, and reduced-motion flows.
- [x] Configure a dedicated Netlify site and inspect deployment with the dry-run shortcut.
- [x] Publish and smoke-test the live app.

Game state stays in memory and is cleared on refresh. Share copies only the app URL. No backend or sign-in is required. New-app deployment must exclude unrelated unfinished changes in other apps. The shared app directory remains unchanged, so existing frontends do not need a release.

Follow-up ideas: custom prompt packs, team challenges, QR-linked rooms on separate phones, and translations.

## Release result

Live: https://buildio-truth-or-dare.netlify.app

Netlify project: `5c348fbf-0075-460b-81d0-cebfb9115f85`. Published static deploy: `6b1c0e5158f1a79d133d1a71`. [Deployment log](https://app.netlify.com/projects/buildio-truth-or-dare/deploys/6b1c0e5158f1a79d133d1a71).

The release uses Next.js `output: "export"` and uploads only `out/`. An initial server-runtime release encountered network failures, so the browser-only game was exported statically. A process-local DNS workaround was used for the release; no system resolver settings were changed. No backend or existing app was deployed.

Verification: five Node logic tests; zero-warning ESLint; typecheck; production static build; deployment-script checks; desktop/mobile browser interaction checks locally and against production. Verified 320px layout, 2–10 players, keyboard spin, exact bottle alignment, prompt cycling, skip/completion/reset, timer pause/reset/expiry, all packs, More Apps, and legal pages. Main page, legal pages, favicon, Apple icon, social preview, robots, and sitemap returned HTTP 200. No browser runtime errors were observed.

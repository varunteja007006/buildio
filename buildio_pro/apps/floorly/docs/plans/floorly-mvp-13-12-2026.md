---
model: gpt-6.3-astra
last-updated: 13-12-2026
user: varun
---

# Floorly MVP

Create a browser office where colleagues join an invite-only floor, move avatars,
see teammates, exchange text messages, and explicitly join nearby voice conversations.

## Stack and boundaries

- Next.js 16, TypeScript, shared shadcn/ui, Tailwind, Phaser, Convex, LiveKit.
- New frontend: `apps/floorly`; isolated backend: `packages/floorly-convex-backend`.
- Convex Auth provides Google login for connected offices. Existing username
  and password component storage is retained but no longer exposed for sign-in.
- Convex stores offices, memberships, positions, presence, and bounded message history.
- Phaser renders locally, collides with furniture, and interpolates remote avatars.
- Throttle movement updates; stop sending when idle; expire stale presence.
- LiveKit connects only after a user chooses voice. Keep API secrets in the backend.
- Voice uses explicit office zones and distance-based listening; zones are shared
  conversation spaces, not private rooms. Never advertise client muting as privacy.
- No new production infrastructure or paid plans. Use capped free tiers initially.
- Preserve unrelated workspace changes; no commits, pushes, or production deploys.

## Parallel implementation

- [x] Primary: scaffold, shared contracts, authentication UI, reactive hooks,
      LiveKit integration, environment examples, integration and verification.
- [x] Backend agent: isolated schema, auth, office membership and invites,
      positions/presence, chat, authorized LiveKit tokens, meaningful backend tests.
- [x] Canvas agent: Phaser floor, furniture, movement/collisions, avatars,
      interpolation, responsive canvas and keyboard/touch input.
- [x] UI agent (GPT-6 Luna): presentational lobby, office chrome, teammate/chat
      panels and media controls, shared UI and More Apps.

## Acceptance checks

- [x] App builds without cloud credentials and offers an explicitly local preview.
- [x] Implement account, office creation and unguessable invite flows.
- [x] Implement member-only reads/chat and voice tokens; helper authorization tests pass.
- [x] Implement tab-owned sessions, heartbeat, explicit leave and scheduled expiry.
- [x] Position validation covers coordinate limits, furniture, speed and ownership.
- [x] Chat validates length and loads bounded recent history.
- [x] Voice has explicit join, mute, leave, error and disconnect handling.
- [x] Browser smoke: floor loads, keyboard movement changes rendering, mobile
      layout fits, cloud controls are disabled in preview and leaving removes canvas.
- [x] Focused lint/typechecks and 12 unit tests pass; all 14 workspace builds pass.
- [ ] Verify real Google sign-in, multi-user office/presence/chat and microphone
      calls against dedicated configured services (external setup required).

## Verification notes

- Full workspace build: `pnpm build --concurrency=2` (14 successful tasks).
- Focused frontend lint/typecheck, backend typecheck, four frontend and eight
  backend tests passed. The web app's typecheck also passed.
- Production-browser smoke uses `tests/browser.smoke.mjs` against `next start`
  with a local headless Chromium executable. No browser testing dependencies added.
- Corrected Phaser ESM imports, effect cleanup from browser scroll API returns,
  Strict Mode session ownership, final movement throttling and valid corner turns.
- Corrected the authenticated lobby's stale display-name error: validation now
  appears beside the name field, focuses it when empty, clears after valid input,
  and submits the visible value even before an autofill input event. Replaced the
  oversized second headline with a compact intro and responsive create/join cards.
- Isolated browser checks using the real lobby components and mocked network calls
  passed for name-error recovery, trimmed create payload/color, autofilled join,
  one page heading, and desktop/mobile card layouts. Focused lint, typecheck,
  four frontend tests, and the frontend build passed after this fix.
- Dedicated development project created: `floory`, deployment `amicable-bee-453`
  in `eu-west-1`. Local frontend points to its `.convex.cloud` URL.
- Official code generation succeeded against the dedicated development project,
  replacing the bootstrap bindings; its TypeScript check passed.
- Google OAuth client credentials are configured privately on development only;
  `SITE_URL` is `http://localhost:3031`. Backend upload/typecheck succeeded.
- Live checks passed: Google login initiation uses the correct regional callback
  and PKCE; untrusted redirects are refused; callback route is mounted.
- LiveKit URL, API key and secret are configured privately on development only.
  A server-side room-list request authenticated successfully (zero active rooms).
- Completing Google sign-in in a browser and actual microphone calls remain
  pending; service credentials are now configured.

## External setup and release

- Dedicated Convex development project is configured and this backend is uploaded.
- Verify Google's Web application OAuth client permits callback
  `https://amicable-bee-453.eu-west-1.convex.site/oauth/google/callback`.
- LiveKit development project credentials are configured and API authentication
  is verified. Complete a two-user microphone test.
- Verify with two separate signed-in users, including an outsider access test.
- Production requires a Floorly Netlify site/mapping and production backend config.
- Register Floorly in the shared app directory as part of its first release.
- Later: video, screen sharing, editable layouts, durable account recovery,
  stronger room permissions, usage measurements and larger-room transport tuning.

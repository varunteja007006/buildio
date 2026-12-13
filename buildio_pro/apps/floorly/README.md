# Floorly

A shared 2D office built with Next.js, shared shadcn/ui, Phaser, Convex and LiveKit.

## Try the floor

From the monorepo root, run `pnpm --filter=floorly dev` and visit
`http://localhost:3031`. Signed-out visitors start in a local isometric demo with
three labeled sample colleagues. Walk immediately or follow the three short steps.
Skip goes straight to sign-in when configured. Without a backend, explore freely
and replay the tour. The demo mounts no chat or microphone client. Signed-in
members start in the lobby and can reopen the preview there.

Phaser draws the [original artwork](docs/knowledge-base/office-art-13-12-2026.md).
Only rendering and directional input use isometric coordinates. The backend still
receives logical floor positions, with speed 190 units/s and a shared-area
listening radius of 240 units. Focus the floor for keyboard movement or hold a
direction button. The camera follows automatically. People and Chat share a
switcher on narrower screens.

## Connect your team

1. Create a dedicated Floorly Convex development project. Configure it with
   `pnpm --filter=@workspace/floorly-convex-backend exec convex dev --configure`.
   Use this package's backend, not the shared games deployment.
2. Set the backend's required Google variables during project setup:
   `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET`, and
   `SITE_URL=http://localhost:3031`. Use the Convex dashboard's environment settings.
3. In Google Cloud Console, configure the OAuth consent screen and a **Web application**
   OAuth client. Set the authorized redirect URI to
   `<CONVEX_SITE_URL>/oauth/google/callback`. Copy `CONVEX_SITE_URL` from the
   backend's `.env.local`; regional deployments include a region in the hostname.
   This development project's exact callback is
   `https://amicable-bee-453.eu-west-1.convex.site/oauth/google/callback`.
   Add your colleagues as test users if the Google OAuth app is still in testing.
4. Finish pushing this dedicated backend and regenerating its bindings with
   `pnpm --filter=@workspace/floorly-convex-backend exec convex dev --once`.
5. Copy `apps/floorly/.env.example` to `apps/floorly/.env.local` and fill in
   `NEXT_PUBLIC_CONVEX_URL` with this deployment's `.convex.cloud` URL.
6. Create a LiveKit Cloud **Build** project. Set `LIVEKIT_URL` (a `wss://` URL),
   `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` in **Convex's** environment settings.
   These secrets must never use a `NEXT_PUBLIC_` prefix or go in browser code.
7. Restart the frontend. Sign in with Google, choose a display name, create an office,
   and share its invite code. Colleagues need their own signed-in accounts.

### Current development setup

The dedicated development deployment is `amicable-bee-453` (Convex project
`floory`). Its backend URL is
`https://amicable-bee-453.eu-west-1.convex.cloud`, already configured in the local
frontend environment. Google OAuth credentials and `SITE_URL=http://localhost:3031`
are configured on this deployment, and the backend functions have been uploaded.
Google login initiation, the regional callback route, PKCE, and rejection of
untrusted redirect origins have been checked. Completing sign-in in a browser is
still required to verify Google's consent/client configuration and token exchange.
LiveKit credentials are configured on the same development deployment. A
server-side room-list request verified the URL/key/secret combination. Actual
microphone calls still need a two-user browser test. Do not put secrets in
`NEXT_PUBLIC_` variables.

The `/tmp` different-filesystem message is informational. If a watcher has trouble,
use a temporary folder inside the package's ignored `node_modules` directory:

```sh
mkdir -p packages/floorly-convex-backend/node_modules/.cache/convex-tmp
CONVEX_TMPDIR="$PWD/packages/floorly-convex-backend/node_modules/.cache/convex-tmp" \
  pnpm --filter=@workspace/floorly-convex-backend exec convex dev --once
```

Google is the primary login. Optional username/password accounts are separate
identities with separate office membership; there is no automatic email linking.
Password recovery is outside this first version.

## How it works

- Click the floor and use WASD/arrow keys, or hold the touch direction buttons.
- Movement renders locally and sends at most approximately five updates/second.
- Offices support 24 members, up to 48 active tabs, and three tabs per member.
- Idle sessions heartbeat every 15 seconds and expire after 45 seconds.
- Chat displays the latest 50 messages and retains up to 100 per office.
- **Join voice** requests a microphone-only token after checking office membership.
  Nearby people in the same floor area become audible. All areas are shared:
  client subscription controls are listening behavior, not private-room security.
- Leave voice when done: connected participant time counts toward LiveKit usage.

## Verify and release

Run `pnpm --filter=floorly lint`, `pnpm --filter=floorly typecheck`,
`pnpm --filter=floorly test`, `pnpm --filter=floorly build`, plus
`pnpm --filter=@workspace/floorly-convex-backend typecheck` and its `test` script.
Backend bindings have been regenerated against the dedicated development project.
Code generation does not activate the Google login or replace the required backend
deployment after credentials are configured.

The optional production-browser smoke check needs a local Chromium executable:
`node apps/floorly/tests/browser.smoke.mjs http://localhost:3031 /path/to/chromium`.
Run it from the monorepo root while `pnpm --filter=floorly start` is running.

Cloud sign-in, multi-user sync, and real microphone calls require the setup above.
Before publishing, test two accounts in separate browsers and verify an outsider
cannot read office data or request a voice token. Floorly has no production Netlify
site mapping yet. Hosting setup and a production Convex/Google/LiveKit configuration
are required before release; this implementation does not modify existing sites.

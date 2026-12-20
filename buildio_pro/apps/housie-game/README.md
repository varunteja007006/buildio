# Housie

A 1–100 number caller with solo play, shared live rooms, and autopilot.

- Solo draws stay in browser storage. **Share room** creates a room before or after drawing and preserves all called numbers.
- Send the displayed link to players. Guests see the live board and cannot draw, reset, or change autopilot. The host key stays in the host browser, outside the shared link. Reopening that room in the same browser restores host controls.
- **Start autopilot** also creates a room if necessary. Presets are 30 seconds, 1 minute 30 seconds, 2 minutes 30 seconds, and 3 minutes 30 seconds. The first draw follows the selected interval. Convex schedules draws even when the host tab closes. Pause before drawing manually; all 100 numbers stops autopilot automatically.
- Reset clears the board for everyone, pauses autopilot, and keeps the same link. Keep the host browser's site data to retain controls.
- A daily cleanup deletes shared rooms after seven days without a draw, reset, or autopilot change. Rooms with a scheduled autopilot draw stay available. Opening a room link does not extend its lifetime. Rooms created before activity tracking get a full seven-day grace period from the first cleanup that finds them.

Run commands from the monorepo root. Copy this app's `.env.example` to `.env.local` to use the development backend locally; production uses the URL in `netlify.toml`.

```sh
pnpm --filter=housie-game typecheck
pnpm --filter=housie-game lint
pnpm --filter=housie-game test
HOUSIE_TEST_CONVEX_URL=https://colorless-squirrel-700.convex.cloud pnpm --filter=housie-game test
```

The integration check requires the current backend functions deployed to development. It verifies guest permissions, history preservation, live subscriptions, concurrent draws, interval validation, actual scheduled draws, pause/reset cancellation, and automatic completion. It takes about 90 seconds and leaves test rooms with autopilot paused. Production URLs are rejected.

Release using the existing workspace scripts after verification:

```sh
pnpm deploy:housie-game --dry-run
pnpm deploy:housie-game --with-convex
```

The second command updates the shared production Convex backend before publishing Housie to Netlify.

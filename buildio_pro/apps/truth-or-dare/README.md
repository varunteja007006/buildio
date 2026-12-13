# Truth or Dare

A same-screen bottle spinner for any group size. Place the screen in the middle and spin; the bottle stops at a random angle. The app keeps a round counter and lets you spin again. No names or setup are needed.

No account, backend, environment variables, or saved game data. Game state stays in browser memory and resets when the page reloads. Share copies the public app link, not a multiplayer session.

Run from the workspace root:

```sh
pnpm --filter=truth-or-dare test
pnpm --filter=truth-or-dare lint
pnpm --filter=truth-or-dare typecheck
pnpm --filter=truth-or-dare build
pnpm --filter=truth-or-dare start 3021
pnpm deploy:truth-or-dare --dry-run
pnpm deploy:truth-or-dare
```

Production: https://buildio-truth-or-dare.netlify.app

Next.js exports static files into `out/`. The deployment shortcut builds and uploads only that directory; no Next.js server or Netlify functions are needed. The local start shortcut uses Fedora's Python 3 static HTTP server.

More Apps reuses the shared Buildio directory. This release is isolated to the new app; existing applications do not need to be republished.

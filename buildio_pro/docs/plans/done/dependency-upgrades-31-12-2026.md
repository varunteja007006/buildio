---
model: vercel/zai/glm-5.3-flash
last-updated: 31-12-2026
user: varun
---

# Dependency upgrades (workspace-wide), December 2026

Full pass over the pnpm catalog and app-level pins: security override, easy
patch/minor bumps (including next 16.5.3), then breaking majors one at a time.
Every phase validated with `pnpm install`, `pnpm -r typecheck`, and
`pnpm build` (15/15). All work committed locally; nothing pushed, nothing
deployed (per release scope: no production hosting changes for routine dep
work).

## Checklist

- [x] Phase 0: node-forge `>=1.5.0` override (Expo CLI chain, 4 advisories).
- [x] Phase 1: catalog easy bumps (next 16.5.3, lucide-react 1.96.0, mantine
      9.9.2, three/@types/three 0.188.0, convex 1.52.0, ai 7.1.21, axios
      1.23.0, react-query 5.109.0, react-hook-form 7.94.0,
      react-resizable-panels 4.28.1, shiki 4.8.2, streamdown family incl.
      @streamdown/mermaid 2.0.0, base-ui 1.10.0, animate-ui 2.5.2,
      elevenlabs 1.26.8, aws-sdk 3.1197.0, presence 0.4.1, import-x 4.20.5,
      @types/react 19.3.4) + app pins (better-auth 1.7.32, trpc 11.37.2,
      resend 6.51.2, radix-ui 1.10.1, recharts 3.11.3, konva 10.14.0, ...).
      `packages/ui` adapted to country-data-list 1.7.0 optional-field types.
- [x] Phase 2: @tanstack/react-table 9.3.8 (full v9 migration, 45 files).
- [x] Phase 2: @hookform/resolvers 7.0.37.
- [x] Phase 2: motion 15.0.3 (portfolio moved to `catalog:`).
- [x] Phase 2: @react-email/render 2.3.2 (declared but unused in source).
- [x] Phase 2: mongodb 8.0.0.
- [x] Phase 2: @blocknote/* 0.59.0.
- [x] Phase 2: phaser 4.3.0 (Vector2 fillPoints fix in draw-office).
- [x] Final audit re-run.

## Results

`pnpm audit --prod`: 48 -> 16 vulnerabilities (9 low / 22 moderate / 17 high
-> 12 moderate / 4 high). Fixed by the pass: node-forge (override), axios
<1.22, katex <0.18.2 (via @streamdown/math 1.1.0).

Remaining 16 are upstream-controlled transitive chains:

- eggsy Expo 56 toolchain (zod 3.x via @expo/cli, ua-parser-js, glob,
  minimatch, decode-uri-component, terser) — clears with a future Expo SDK
  bump; not overridable safely.
- expense-tracker domutils via htmlparser2/html-to-text under
  @react-email/render/resend — htmlparser2 pins `domutils ^3`, so an override
  would break it; wait for upstream.
- shadcn CLI -> ts-morph -> minimatch (tooling).

## Deliberately skipped

- typescript majors (TS7 native-compiler line) — deferred by owner.
- eslint 9 -> 10 — deferred by owner.
- @types/node major (catalog stays 20.19.43) — deferred by owner.
- eggsy Expo/RN package set — pinned to Expo SDK 56 by design.
- Root `package.json` (prettier/turbo/shadcn patch bumps) — file carries
  unrelated WIP (deploy:learning-hub script); left untouched.
- dotenv 17 -> 18, eslint-config-prettier 9 -> 10, globals 15 -> 17,
  eslint-plugin-react-hooks 5 -> 7 — unrequested majors in dev tooling.

## Notes / follow-ups

- Smoke-test the floorly isometric office in a browser: phaser 4 rewrote the
  renderer; typecheck/build cannot verify visuals.
- streamdown @streamdown/mermaid 2.0.0 bundles mermaid 12 — verify diagram
  rendering in cortex chat at next manual pass.
- First `pnpm build` after the next bump required clearing stale `.next`
  dirs (one-time 16.4.6 -> 16.5.3 Turbopack artifact).
- Renovate will keep picking from the new baselines; `minimumReleaseAge`
  (60h) still applies.

---
model: zai/glm-5.3-flash
last-updated: 31-12-2026
user: varun
---

# learning-hub — Build plan

Markdown-first learning hub (initial content: the SA Learning Path, 36 modules / 9 phases) with
Google-authenticated progress tracking on the shared Convex backend. Deployed to Netlify at
`learning-hub.buildio.pro`. Content pipeline is re-runnable so new topics (Practice repo notes,
new exports) can be added without code changes.

## Architecture decisions

| Area | Decision |
|---|---|
| App | `apps/learning-hub`, Next.js 16 + Turbopack, static export (`output: "export"`) — truth-or-dare deploy pattern |
| Content | Markdown files in `apps/learning-hub/content/<collection>/...`, rendered with `react-markdown` + `remark-gfm`; code via `@workspace/ui` CodeBlock parts |
| Pipeline | `scripts/import-guide-html.mjs` decompiles the compiled HTML export → md; `scripts/build-manifest.mjs` globs content → `content/manifest.json`. Both re-runnable |
| Progress | Shared backend `games-convex-backend`: `learning_progress` table + `learningHub.ts` functions, auth via existing `googleAccount(ctx)` |
| Auth | Google sign-in day one (`useAuthActions().signIn("google")` through shared `ConvexClientProvider` from `@workspace/game-ui`) |
| Deploy | Netlify static upload (`out/`), site `learning-hub`, `pnpm deploy:learning-hub`, backend via `--with-convex` |
| UI | Sidebar (phases/modules, completion ticks), reader with prev/next, progress dashboard, `animate-ui` scroll-progress + Confetti on completion; MoreAppsFooter |

## Contracts (binding for all agents)

### Module id

`<collection>/<relative path without .md>` — e.g. `sa-learning-path/01-fundamentals/01-system-design-basics`.
Stable across re-imports; progress rows key on this string (validated `v.string()` max 200 chars).

### `content/manifest.json` (generated, committed)

```json
{
  "generatedAt": 0,
  "collections": [
    {
      "id": "sa-learning-path",
      "title": "SA Learning Path",
      "description": "Complete study guide with interview-ready examples",
      "sections": [
        {
          "id": "phase-1",
          "title": "Phase 1 — Fundamentals",
          "modules": [
            {
              "id": "sa-learning-path/01-fundamentals/01-system-design-basics",
              "title": "System Design Basics & Thinking",
              "number": "1.1",
              "file": "sa-learning-path/01-fundamentals/01-system-design-basics.md",
              "readingMinutes": 9
            }
          ]
        }
      ]
    }
  ]
}
```

Rules: module order = sorted file path order inside each section; sections keep their discovered
order (phase prefix sort). `number` from the leading `NN.M` in the h1 (or filename), else null.
The README.md of a collection is imported as a module too (it is the intro module).

### md files

- No YAML frontmatter required; scripts derive title/number from the first `<h1>`/filename.
- GitHub-flavoured markdown; fenced code blocks with language tags.
- Internal links in the source HTML (`.md` hrefs) are rewritten to app routes `/<module-id>`.

### Convex API — `learningHub` module (shared backend)

All object-form syntax, validators + `returns`, auth via `googleAccount(ctx)` (throws
`ConvexError("Sign in to track progress.")` when absent):

- `listMyProgress()` → `v.array(progressRow)` where row = `{ moduleId: v.string(), status: v.union(v.literal("in_progress"), v.literal("completed")), completedAt: v.optional(v.number()), openedAt: v.number(), updatedAt: v.number() }`
- `markOpened({ moduleId })` → `v.null()` — upsert; openedAt=now, status→in_progress only if currently absent
- `setCompleted({ moduleId, completed })` → `v.null()` — completed → status=completed + completedAt=now; else status=in_progress, completedAt removed
- `resetProgress()` → `v.null()` — delete every row for the caller

Table `learning_progress` (in `lib/learningHub.schema.ts`, spread into schema.ts):
`{ accountId: v.id("santa_guests"), moduleId: v.string(), status: v.union(...), completedAt: v.optional(v.number()), openedAt: v.number(), updatedAt: v.number() }`
with indexes `by_accountId` and `by_accountId_and_moduleId`.

### Auth origins (`packages/games-convex-backend/convex/auth.ts`)

Add `"https://learning-hub.buildio.pro"` to the prod origins and `http://localhost:3032` to the
localhost list.

### Env / ports

- Dev port: **3032** (3015–3024, 3026, 3031 taken)
- Dev deployment: `https://colorless-squirrel-700.convex.cloud` (app `.env.local`, gitignored)
- Prod deployment: `https://next-condor-138.convex.cloud` — baked into the static build via app
  `.env.production` (public URL, committed) so the script's local build embeds it
- `environment.d.ts` declares `NEXT_PUBLIC_CONVEX_URL: string`

## Task breakdown

| Task | Owner | Status |
|---|---|---|
| Plan + contracts (this file) | primary | done |
| Content pipeline scripts + generated md + manifest | agent A | done |
| App implementation (`apps/learning-hub`) | agent B | done |
| Shared backend: schema, learningHub.ts, auth.ts, `_generated` regen | primary | done (dev live; prod via deploy) |
| BUILDIO_APPS entry + icon for learning-hub | primary | done |
| Deploy wiring: netlify.toml, deploy script case, package.json shortcut, docs table | primary | done |
| Netlify site + env + `deploy:learning-hub --with-convex` + live verify | primary | done (live; custom domain pending Cloudflare CNAME) |
| Google branding compliance (shared GoogleSignInButton, 5 apps) | agent C | done |
| Footer refresh deploys (11 sites) | primary | done — all live sites carry the Learning Hub entry; web blocked briefly by the other thread's react-table v9 work, deployed after it stabilised |

## What's needed from the user

- **Cloudflare DNS (pending)**: add CNAME `learning-hub` → `learning-hub-app.netlify.app`
  (proxied, same as other apps). Until then the site answers on
  `learning-hub-app.netlify.app`.
- Netlify CLI was already authenticated ✓.

## What's next

1. ~~Agents deliver + review~~ done.
2. ~~Regen `_generated`, typecheck/lint/build, integration~~ done.
3. ~~Netlify site + env~~ done; deploying with `--with-convex`, then verify live.

---
model: gpt-6.1-sol
last-updated: 13-12-2026
user: varun
---

# Billezy and Scribble performance

Implement the two selected findings from the performance audit while retaining existing workspace edits.

- [x] Replace Billezy's full-ledger live subscription with metadata and maintained financial summaries.
- [x] Paginate indexed active expense and repayment history; load share explanations on expansion.
- [x] Update summaries atomically for expense add/edit/delete/restore, repayment record/undo, and currency conversion.
- [x] Backfill existing groups in bounded batches, restart on ledger changes, and expose recoverable failures without displaying partial balances.
- [x] Batch Scribble's pointer preview updates with requestAnimationFrame and memoize completed lines in the same Konva layer to preserve erasing.
- [x] Cancel stale drawing frames on pointer end, clear, turn/context change, and unmount. Preserve final coordinates within the server's 512-coordinate limit.
- [x] Run both app typechecks, lint checks, and production builds; typecheck the shared backend.
- [x] Run all 29 Billezy tests against the configured development deployment, including pagination and financial lifecycle checks.
- [x] Run Scribble's available unit tests. Its two existing integration suites require a local backend and cannot run against the configured cloud development backend.
- [x] Inspect both Netlify production deployment configurations with dry runs.
- [x] Obtain authorization to include pending Housie and Secret Santa backend edits in the coordinated release.
- [x] Publish the shared production backend, then Billezy and Scribble frontends.
- [x] Verify production responses and record deployment URLs.

## Implementation notes

Billezy's overview reads group metadata, at most 50 members, and summaries. Expense lists start at 10 records per payer; repayment history and expanded share details start at 20. Requested history page sizes are capped at 50. Backfill transactions read at most 100 ledger records. The legacy full-snapshot query and offline HTML export remain available on demand and retain their existing single-query size limits.

The Scribble change reduces React preview updates and completed-line renders. Konva still redraws one composited layer, so frame-time gains have not been measured and raster caching is not claimed.

## Validation

- Billezy: 29 tests passed with `BILLEZY_TEST_CONVEX_URL=https://colorless-squirrel-700.convex.cloud`, including concurrent repayment protection, 61-expense pagination, currency conversion, and trash/undo idempotency.
- New summary tests compare maintained totals with complete-ledger calculations through 1,000 ledger operations and cover bounded legacy backfills, concurrent-write restarts, and recovery from invalid records.
- Both frontend production builds, typechecks, and lint checks passed. The shared backend typecheck passed.
- Pending backend review: Housie's additive room/autopilot tables and functions; Secret Santa's structured removal errors; Scribble's optional word-length hints. Housie and Secret Santa unit tests passed; their local/backend integration suites were not all configured.

## Release

The user authorized publishing the current shared backend, including the pending Housie and Secret Santa edits, followed by Billezy and Scribble. No commits or pushes are included in this task.

Production release completed:

- Shared Convex backend: `https://next-condor-138.convex.cloud`.
- [Billezy](https://billezy.buildio.pro), [Netlify deployment](https://app.netlify.com/projects/billezy/deploys/6b1e9e2c4513fd9d967346dd).
- [Scribble](https://scribble.buildio.pro), [Netlify deployment](https://app.netlify.com/projects/buildio-scribble/deploys/6b1e9e8f8ec4671df90331ee).
- Both production homepages returned HTTP 200. Published feature chunks matched the release artifacts and referenced the production backend rather than the development deployment.
- A disposable production Billezy group verified exact 101-cent splitting, paginated history, repayment record/undo, and trash/restore. The group was deleted after verification.
- No commits or pushes were made. Existing unrelated workspace edits remain in place.

## Follow-up

Measure drawing frame times and large-group query latency with representative workloads. The two Scribble integration suites still need a local Convex deployment for their full gameplay checks.

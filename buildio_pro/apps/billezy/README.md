# Billezy

## Money and repayments

- Trip total includes active expenses only, never repayments.
- A person's share is the sum of their exact, cent-rounded expense allocations.
- Remaining balance = expenses paid − share + repayments sent − repayments received.
- Remainder cents go to the first participants in the stored selection order.
- Transfers use greedy matching; they settle all balances but are not guaranteed to minimize the number of transfers.
- Anyone with the group link can edit expenses, record repayments, and undo payment records. These are manual records, not verified bank transactions.
- Deleted expenses stay in trash until restored, explicitly deleted permanently, or the group expires. Existing repayments remain when expenses change.

## History and live totals

- The group screen subscribes to `billOverview.getGroup`, which reads group metadata, at most 50 members, and maintained financial totals. It does not download the full expense or repayment ledger.
- Each person's expense list initially loads 10 active expenses. Repayment history and expanded share explanations load 20 records at a time. The server caps requested history pages at 50 and uses active-record indexes. Loading older history never changes the complete trip totals or settlements.
- Expense creation, edits, trash/restore, repayment record/undo, and currency conversion update totals in the same transaction as the ledger change. Cent remainders preserve the stored participant order.
- Existing groups build their initial summary on first visit in background batches of at most 100 records. Partial totals are never displayed. A ledger version invalidates and restarts a backfill if an expense or repayment changes during its scan. Invalid legacy ledgers show a retry/download message.
- `bills.getGroup` remains a legacy full snapshot for older clients, and HTML export still reads the complete ledger on demand. Those paths retain Convex's single-query size limits; they are not used for the new live screen.

## Recent bills, retention, and offline copies

- Guest history keeps the last 50 group links and names in browser storage. Google sign-in keeps a separate list of up to 50 recently opened groups in Convex, synced across devices. Signing in never imports browser history. Sign out to return to the browser list. Removing a link leaves the bill intact and does not change its expiry or anyone else's access.
- Groups expire **six calendar months after creation**, regardless of later visits or edits. Dates use UTC, with month-end dates clamped to the destination month's last day. A daily Convex cron removes expired groups and all their members, expenses (including trash), and repayment records (including undone records), in bounded batches. A separate daily check removes synced recent links whose group no longer exists.
- Each group shows its deletion date and a **Download HTML** button. The standalone file opens offline and can be printed to PDF using the browser. It contains members, all expenses and repayment records with their statuses, a financial summary of active records (total spent, per-member paid/share/repayments, who still owes or receives what, and remaining settlement transfers), and a complete JSON snapshot with original IDs and exact integer cents. Permanently deleted records cannot be exported. Keep the file private: it contains the group's full data.
- **Destructive rollout:** once the updated backend is deployed, existing groups older than six months become eligible for permanent deletion. Save any old bills you need before enabling the cron. History in localStorage is not a backup.

## Checks

From `buildio_pro/`:

```sh
pnpm --filter billezy test # Node.js 22.18+ (native TypeScript support)
pnpm --filter billezy typecheck
pnpm --filter billezy lint
pnpm build:billezy
```

The money checks include the example trip and 1,000 deterministic randomized trips.

To also run the backend integration check, set `BILLEZY_TEST_CONVEX_URL` to a **development** deployment with these functions deployed. It creates and deletes only its own disposable test groups:

```sh
BILLEZY_TEST_CONVEX_URL=https://your-dev-deployment.convex.cloud pnpm --filter billezy test
```

## Deployment

Deploy `packages/games-convex-backend` to the frontend's Convex deployment **before** deploying the updated frontend. The summary fields and history indexes are additive. Existing groups build their summary on first visit; no destructive data migration is needed. `convex codegen` generates bindings but does not publish the application schema/functions.

When a release includes backend changes, follow the [production Convex deployment steps](../../AGENTS.md#deploying-convex-changes-manually) first. The backend deployment registers the retention cron. Verify that the frontend's `NEXT_PUBLIC_CONVEX_URL` points to `https://next-condor-138.convex.cloud`.

Publish the frontend manually to the `billezy` Netlify project. Follow the [Netlify deployment guide](../../docs/knowledge-base/netlify-manual-deploys-29-11-2026.md), including the build-command check. The saved Netlify build command includes a production Convex deploy.

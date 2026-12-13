---
model: gpt-6.1-sol
last-updated: 13-12-2026
user: varun
---

# Group currency editing

Add a Currency action to existing groups. Ask the person making the change whether to retain the numeric amounts or convert them using a manually entered exchange rate. Preview the rate and explain rounding before saving.

- [x] Inspect group, expense, repayment, trash, and archive behavior.
- [x] Add the dialog with consistent mobile controls and explicit conversion choice.
- [x] Add a validated atomic mutation scoped to the supplied group link.
- [x] Include deleted expenses and undone repayments in conversion.
- [x] Guard stale expense forms and repayment saves with their source currency.
- [x] Test exact decimal rounding, invalid inputs, group scoping, stale currency, and no partial updates.
- [x] Run frontend and backend checks and verify against development.
- [x] Inspect the production diff and release the verified backend/frontend changes.

Conversion rounds each record half up to integer cents. All records are validated before writes. Reject amounts that become zero or exceed safe integer money limits. Cap atomic conversion at 1,000 expense and repayment records. Use the existing link-based edit capability model and reject a stale source currency to avoid applying a rate twice.

Also move Download HTML below the retention notice on mobile. Preserve unrelated workspace changes; inspect the shared backend release diff before publishing.

Verification: 23 tests passed with no skips against `colorless-squirrel-700`, including stale expense and repayment requests; frontend lint, typecheck, production build, backend typecheck, formatting, and whitespace checks passed. Production dry-run against `next-condor-138` reported no index changes. The user approved the shared production release, including existing Scribble hint and Secret Santa error-message edits.

Released the backend to `next-condor-138` and Billezy to [billezy.buildio.pro](https://billezy.buildio.pro). Netlify deployment: `6b1e3f15ea0f174f7c6faced`. Verified the production currency mutation and source-currency validators through function metadata, the homepage HTTP response, and published assets containing the currency dialog and responsive Download HTML layout. A concurrent workspace build replaced generated output during the initial upload; the frontend-only retry succeeded after that build finished.

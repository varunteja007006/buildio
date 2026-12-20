---
model: gpt-6.2-sol
last-updated: 15-12-2026
user: varunteja
---

# Keep guest content when registering with Google

Status: ongoing. The merge passed local Convex integration checks and shipped to production on 15 December 2026. The account-save page and Google sign-in redirect passed production smoke checks. Completing sign-in and the merge with a real Google account remains pending.

## Agreed behavior

- A guest can choose **Save my account with Google** without signing out first.
- A new Google account receives the guest's content. An existing Google account combines its content with the guest's content.
- If both profiles belong to the same drawn room, pause the entire merge. Preserve both profiles until the host explicitly resets every affected draw, then let the user retry.
- Never reset a draw, delete wishlist items, or partially transfer content as a side effect of registration.

## Original behavior

- `convex/auth.ts` uses Convex Auth with `usersTable: "santa_guests"`; `santaUsers.createUser` always inserts a separate Google profile.
- Guest authentication uses `localStorage.userToken`. Google authentication takes priority in `components/providers.tsx` and the shared user store.
- `convex/utils.ts:getUserFromToken` is the authorization boundary for rooms, wishlists, chat, profile changes and presence. It already refuses guest-token access to Google profiles.
- Rooms, memberships, wishlists and assignments reference `santa_guests` IDs. Chat messages reference assignment IDs, so retaining assignment documents retains their messages and reactions.
- Wishlists capped additions at 15 items and reads at 20 items so older lists remained visible. Combining lists can exceed both limits.
- Installed versions inspected: `@convex-dev/auth` 2.1.0 and `convex` 1.50.0. The Google setup/callback signatures provide no guest-token argument or ready-made guest merge operation. Keep OAuth intact and merge after verified Google sign-in.

## Account and content rules

Use the authenticated Google profile as the destination ID, for both new and existing Google accounts. Move references from the guest to that ID in one transaction. This gives existing room APIs one identity and avoids permanent alias resolution across every read.

| Case                                     | Merge rule                                                                                                                                                                                                                                |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Different rooms                          | Union the room lists; transfer guest ownership, host rights, membership and wishlist ownership.                                                                                                                                           |
| Both profiles in the same lobby          | Keep one membership under the Google ID; retain the earliest join time. Preserve all wishlist records, including matching text, links and images.                                                                                         |
| Both profiles in the same drawn room     | Return the blocking rooms; write nothing. Host resets are separate, explicitly confirmed actions affecting the whole room. Resetting invalidates the old draw and access to its assignment chats; explain that cost before the host acts. |
| Only one profile belongs to a drawn room | Replace guest references in both sides of assignments where needed. Keep assignment IDs, recipient relationships, draw time, reveal approvals and chat counters unchanged. Do not redraw.                                                 |
| Ownership and host roles                 | Transfer each guest-held role to Google. Preserve a third person's host role; do not infer host from owner when `santaHostId` is explicit.                                                                                                |
| Combined wishlist exceeds 15             | Preserve every record and paginate all wishlist views. Keep the current 15-item limit for new additions and allow reading, editing and removing imported overflow.                                                                        |
| Scheduled lobby draw                     | Keep the schedule if the resulting membership is valid. If deduplication would leave fewer than two participants, block until the host cancels/reschedules or another participant joins. Recheck inside the merge transaction.            |
| Profile appearance                       | For an empty Google profile, preserve the guest name, emoji and role. For an established Google profile, keep its preferences and fill missing optional preferences from the guest. Return the rule in the preview.                       |
| Repeated request                         | A guest tombstone records `mergedInto` and `mergedAt`; retry by the same authenticated destination succeeds without duplicating records. Another destination is refused.                                                                  |

An empty Google profile means no room/content references and no prior completed merge. Record the completed merge on the destination so a later guest merge does not overwrite its chosen name again.

## Sign-in and merge experience

1. Show the save action on the guest's room list/profile area, with copy explaining that Google saves access across devices.
2. Before starting OAuth, retain the guest credential in its existing browser storage. The app-scoped intent expires after 24 hours. It stores the source ID, return path, start time, original sign-in state and a token digest so completion only clears the intended guest credential. OAuth state and redirect URLs carry no guest credentials.
3. Return to an app-owned completion screen. Let the normal Google flow establish a verified session, then present a server-generated merge preview using that session plus the guest credential. Show affected room and wishlist counts, profile preference behavior and blockers without revealing assignments.
4. Require the user to confirm combining with the signed-in Google profile. Submit the merge mutation; it rechecks everything rather than trusting the preview.
5. On success, verify the destination profile/content is available, then clear the old guest credential and pending intent and return to the original room/list.
6. On OAuth cancellation, network failure, conflict or merge cancellation, keep guest access intact. Offer retry or return to the guest profile. Returning to guest signs out only the temporary Google session; it must bypass the current sign-out component's guest-token clearing behavior.
7. Keep the completion screen reachable while blocked; do not automatically navigate into an apparently empty Google profile or erase the source token. Cross-tab completion should converge through the server's merge receipt.

Existing Google sign-in without a pending guest upgrade remains ordinary sign-in. Never silently merge because an old guest token happens to exist in storage. If that token exists, offer the explicit upgrade action.

## Backend implementation

- Add `mergedInto` / `mergedAt` to guest profiles, and a destination merge marker for profile-preference handling. Reject tombstones at the shared authorization boundary; an old guest token must never redirect to its Google destination.
- Add Santa-only preview and merge functions, with validators and explicit return types. Obtain the destination with `getAuthUserId`; accept the guest token as the source proof. Do not use the generic resolver for source lookup: a Google session deliberately overrides its token argument.
- Resolve the source directly through `santa_guests.by_user_token`; require an unmerged guest rather than another Google profile. A client-supplied source ID is only an expectation check, never authorization. Verify the destination exists and is a Google profile.
- Discover all source references with bounded indexed queries, including records left after a participant was kicked. Add indexes for host IDs, wishlist owner IDs, and assignment Santa/recipient IDs; reuse existing owner and membership indexes. Do not assume every historical reference has a current membership.
- Recheck blockers and data invariants in the same mutation that writes. Update `santa_rooms.ownerId` / `santaHostId`, `santa_room_members.userId`, `santa_room_wishlist_items.owner_user_id`, and both assignment user fields. Deduplicate memberships only in undrawn rooms. Keep wishlist and assignment document IDs.
- Validate the resulting drawn-room participant/assignment graph: unique Santa and recipient, no self-assignment, matching membership, unchanged edges apart from identity substitution. Treat inconsistent legacy data as a blocker.
- Mark the source merged and rotate its token in the successful transaction. Keep a minimal tombstone for retry detection; do not delete an auth component user or manipulate provider account mappings.
- Since rotation invalidates source lookup, use the pending source ID to find a receipt on retry, and return success only when its `mergedInto` equals the authenticated Google ID. No receipt lookup may reveal another user's content.
- Cap the total records/bytes processed with a conservative budget verified against installed Convex limits. Read at most budget + 1 before writing; oversized requests return a clear blocker with no changes. Add a staged migration only if actual usage needs it, with a separate design for concurrent writes and recovery.
- Atomic rechecks must cover concurrent joins, ownership transfers, scheduled/manual draws, wishlist edits and competing merges. A losing request retries/reports a conflict; it must not leave half a merge.
- Preserve room permissions through the existing helpers. Poker Planner and Scribble keep their current authentication behavior.

## Implementation checklist

- [x] Trace existing auth, user references, wishlist limits and chat storage.
- [x] Agree on merging existing Google accounts and blocking overlapping drawn rooms.
- [x] Add schema metadata, reference indexes, merge preview and atomic merge.
- [x] Add focused authorization, retry, concurrency and content-preservation checks.
- [x] Add the guest save action and completion/cancel/retry flow.
- [x] Paginate own, participant and recipient wishlist views so imported overflow stays reachable.
- [x] Update login and sign-out copy and auth knowledge-base documentation.
- [x] Run focused typecheck, lint, tests and build and verify shared backend callers.
- [x] Release through the documented Convex and Netlify workflow and smoke-test the production entry points.
- [ ] Complete sign-in and verify the merge with a real Google account.

## Acceptance checks

- A guest with owned/joined rooms, host controls, emoji, wishlists, a revealed recipient and private chat retains them after Google registration, reload, sign-out/sign-in and sign-in on another device.
- An existing Google account retains its content and gains the guest's content; lobby membership appears once and repeated merges do not duplicate anything.
- A shared drawn room blocks the entire merge with zero writes. After an explicit host reset, a new preview and retry succeed. Never auto-reset or expose recipient data in conflict messages.
- A non-overlapping drawn room retains assignments, assignment IDs, reveal state, messages, reactions and read counters. Other participants still see the same recipient person.
- Combining full wishlists keeps every item accessible in all three views; overflow cannot hide behind the old 20-item read limit.
- Invalid/expired tokens, unauthenticated calls, Google-as-source, different-destination retries and forged source IDs cannot claim data. Old guest credentials fail after success; revoked Google sessions cannot fall back to them.
- Lost responses, double-clicks, two tabs, competing Google accounts, concurrent draws and concurrent edits produce either one complete merge or a clean conflict.
- A blocked/cancelled flow preserves guest access. Oversized and inconsistent-data cases change nothing. Other shared-backend apps pass their relevant auth/room checks.

The Node integration tests use real Convex transactions and local Google-profile session fixtures. Set `SECRET_SANTA_TEST_CONVEX_URL` to the local backend and `SECRET_SANTA_TEST_CONVEX_ADMIN_KEY` to its local deployment admin key to run the new account-merge cases. They require a loopback origin and a local key.

Planned commands from the workspace root: `pnpm --filter=secret-santa typecheck`, `pnpm --filter=secret-santa lint`, `pnpm --filter=secret-santa test`, `pnpm --filter=secret-santa build`, and `pnpm --filter=@workspace/games-convex-backend exec tsc --noEmit`. Regenerate committed Convex types with the development deployment when implementing. Any dependency change also requires the repository's full-build checks.

## What we need from the user

No further product decision blocks implementation. A real Google browser sign-in is needed for the final OAuth check; use the existing development OAuth client and configured frontend origin. Production release is a later step through the repository's deployment workflow.

## What next

Complete the browser flow with real Google sign-in in development. Exercise both a new account and an existing account, including cancellation and retry.

References: [Convex Auth OAuth](https://docs.convex.dev/auth/convex-auth/methods/oauth), [existing user tables](https://docs.convex.dev/auth/convex-auth/migrating/existing-user-data). Package APIs were checked against the installed 2.1.0 source rather than inferred from older Auth.js examples.

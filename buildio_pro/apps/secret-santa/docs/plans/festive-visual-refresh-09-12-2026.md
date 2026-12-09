---
model: gpt-6.1-sol
last-updated: 09-12-2026
user: varunteja
---

# Give Secret Santa a warmer Christmas identity

Status: ongoing. The visual refresh and requested UI follow-ups are implemented and prepared for the user-authorized production release. The broader accessibility and backend regression checklist below remains open. The original plan was committed and pushed as `b4bf207`. Release target: `main` and the Secret Santa Netlify frontend; no Convex deployment is needed.

## Review and evidence

- [x] Review all three supplied Christmas design references.
- [x] Navigate the live homepage and its Create or join a room action to the guest/Google entry screen at https://secret-santa.buildio.pro.
- [x] Inspect desktop dark mode (1280 × 800) and mobile light mode (390 × 844), including the loaded sign-in screen. Restore the original system theme preference and close the review tab.
- [x] Read the current landing page, room list, room session, host controls, participant list, wishlists, match reveal, chat, and loading/error components.
- [x] Account for existing uncommitted room-layout, autosave, exchange-date, navbar, and shared snowfall changes. Leave them untouched.
- [ ] Before implementation, navigate an authenticated test room in lobby and drawn states. These screens were reviewed in source, not observed live: the browser session was signed out. No guest, room, draw, or chat records were created for this review.

The site already has falling snow, opt-in music, entrance animations, floating emoji cards, and a red theme. Its identity still relies heavily on generic white/black cards and small emoji. On the mobile homepage, all six floating decorations are hidden, substantial copy precedes the main action, and the action falls below the first viewport. Sign-in presents a functional form with little seasonal character. The current room source has a useful main-column/sidebar layout that should be retained.

## Visual direction

Create the feeling of a Christmas invitation opening into a shared gift exchange.

| Reference                            | What to borrow                                                              | Application                                                                             |
| ------------------------------------ | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 1: illustrated red and cream design  | Friendly, consistent illustrated ornaments; scalloped edge; warm paper      | Primary illustration style, small gift/envelope/star motifs, occasional section divider |
| 2: layered red Christmas tree poster | Rich red depth, a restrained gold star, greenery at the edges               | Hero backdrop, room heading, match envelope; keep the reading area clear                |
| 3: Christmas storefront              | One large focal tree, confident headline, generous spacing between sections | Homepage composition and clear action hierarchy                                         |

Use one illustrated style throughout. The storefront reference guides composition; it does not require a photorealistic product catalogue. Use deep cranberry red, warm ivory, evergreen, and small gold accents. Starting palette: cranberry `#A93632`, ivory `#F7F0DF`, evergreen `#214E3B`, gold `#CBA354`. Validate text contrast before finalizing the colors; gold is primarily decorative.

Use Shantell Sans throughout, following the user's font selection during implementation. Dark mode should use warm burgundy/forest surfaces, readable ivory text, and brighter accents where needed. Retain the user's theme preference.

## Opportunities by screen

| Priority | Screen or moment                              | Proposed change                                                                                                                                                                                                                     | Intended result                                          |
| -------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| P0       | Homepage `/`                                  | Replace the scattered emoji-card composition with one tree-and-gifts illustration beside the headline on desktop. Use a deep-red feature panel against warm ivory, with restrained greenery and a scalloped lower edge.             | A recognizable Christmas identity immediately on arrival |
| P0       | Homepage on mobile                            | Show headline, a short explanation, and Create or join a room before extended details. Place a compact illustration after the action; keep some seasonal artwork visible at small sizes.                                            | An inviting first screen with a reachable action         |
| P0       | Homepage explanation                          | Turn the long feature paragraph into three concise illustrated steps: Gather your group → Share your wishes → Draw a little magic. Keep explicit product, access, privacy, support, and legal information publicly available below. | More visual rhythm while preserving useful disclosures   |
| P0       | Sign-in `/rooms`                              | Present the form as a Christmas invitation: small envelope/seal illustration, “Your seat around the tree awaits,” clear name entry, and existing guest/Google choices.                                                              | Continuity from the festive homepage into the app        |
| P1       | Signed-in room list                           | Add a welcoming heading, gift-tag treatment for recent rooms, and an illustrated empty state with clear guidance for joining/creating. Retain the existing room flow in this visual pass.                                           | A purposeful, welcoming room entrance                    |
| P1       | Room heading                                  | Give the room name a compact invitation-style banner with greenery in a corner and a gift-tag treatment for sharing controls. Include existing exchange-date/draw status where useful, without repeating controls.                  | The room feels like the group's own gathering            |
| P1       | Host controls and schedule                    | Preserve the new grouped controls. Use small calendar, gift, and coin motifs, clearer section labels, and one visually dominant draw action. If adding “days until” copy, derive it from the configured schedule/exchange date.     | Practical controls with seasonal character               |
| P1       | Around the tree                               | Use a small evergreen motif in the header and warmer avatar treatments. Retain compact rows, participant count, presence indicators, and management actions. Animate only a newly arriving row briefly.                             | Make the people feel central without using more space    |
| P1       | Wishlist editor and recipient wishlist        | Use a paper/letter treatment with a small stamp or ribbon near the title. Give empty lists a tiny illustrated gift and a useful prompt. Keep populated rows, link previews, editing, and removal easy to scan.                      | Wishlists feel like letters to Santa                     |
| P1       | My match, before draw                         | Show a sealed illustrated envelope or wrapped gift with a clear waiting state. Keep it visually distinct from an interactive reveal control.                                                                                        | Anticipation before names are drawn                      |
| P1       | My match, after draw                          | On intentional Show match activation, briefly open the envelope and reveal the existing match, followed by a small local star burst. Keep Hide match equally accessible.                                                            | A memorable payoff for the app's central moment          |
| P2       | Santa chat                                    | Add a small “Santa post” envelope accent and an illustrated empty conversation. Keep both conversation labels, unread counts, reactions, and message ownership explicit.                                                            | Warmth without distracting from conversation             |
| P2       | Loading, empty, unavailable, and error states | Reuse the small gift/envelope motifs with plain status text and existing recovery actions. Keep errors calm and actionable.                                                                                                         | A consistent experience beyond happy paths               |
| P2       | Footer and legal pages                        | Use a quiet evergreen/scalloped separator. Retain More Apps, legal links, support information, and music attribution. Keep policy text visually simple.                                                                             | A finished seasonal frame around the experience          |

## Motion and interaction rules

- Keep existing snowfall and music controls; music remains opt-in. Additional continuous particle layers are unnecessary.
- Concentrate animation on meaningful actions: a short envelope reveal, a newly added wishlist item, copied-code confirmation, and a participant joining.
- Use CSS for simple transitions and the installed Motion/shared animation primitives for coordinated effects. Add no animation dependency.
- Keep micro-interactions around 150–250 ms and the envelope reveal under roughly 800 ms. Do not delay access to the match or make animation block controls.
- A successful draw may update the waiting envelope to “Your match is ready”; it must not automatically expose the recipient. Celebrate the explicit reveal locally. Do not replay the celebration on reload, route navigation, or unrelated query updates.
- Respect reduced motion with immediate state changes and static illustrations. Decorative artwork is hidden from assistive technology and never intercepts taps, scrolling, or focus.
- Preserve existing privacy and consent behavior, including match visibility controls and unanimous approval before sharing pairings with the host. Presentation changes must not expand data access.

## Implementation boundaries

| Area                          | Existing files to build on                                                                                                                                                                                 |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App theme and festive frame   | `app/globals.css`, `app/layout.tsx`, `components/navbar.tsx`                                                                                                                                               |
| Homepage and invitation entry | `app/page.tsx`, `app/rooms/layout.tsx`, `components/sign-in.tsx`                                                                                                                                           |
| Room entrance and layout      | `components/room.tsx`, `app/rooms/[roomCode]/page.tsx`, `components/room-header.tsx`                                                                                                                       |
| Room details and participants | `components/room-controls.tsx`, `components/exchange-details.tsx`, `components/draw-control.tsx`, `components/draw-schedule-control.tsx`, `components/participants.tsx`, `components/participant-card.tsx` |
| Letters and gift reveal       | `components/wishlist-editor.tsx`, `components/recipient-wishlist.tsx`, `components/participant-wishlist-dialog.tsx`, `components/my-match-card.tsx`                                                        |
| Chat and status               | `components/santa-chat.tsx`, `components/santa-chat-history.tsx`, `components/room-entry-status.tsx`                                                                                                       |

Scope theme overrides to Secret Santa; do not recolor the shared theme or change other apps. Reuse shared UI primitives. Keep decorative components presentational, colocate small helpers, and use atomic folders only where a new reusable piece warrants one. Keep files within the repository's 250-line ESLint limit.

Start with one tree-and-gifts SVG composition and a few reusable envelope, star, ribbon, and greenery motifs. Use app-local assets and CSS before adding raster imagery. The existing `public/santa_00.png` was inspected: its white rectangular background and detailed cartoon style do not match the proposed cohesive illustration set, so it should not be the hero by default. Do not copy reference imagery into production. The implementation uses original app-local SVG artwork; no raster generation or third-party artwork was needed.

Keep existing autosave, wishlist, scheduling, host permissions, chat, and room entry behavior. This pass needs no backend/schema changes, new API layer, dependency changes, or deployment.

## Delivery order and acceptance

1. [x] Browser-check the authenticated room in lobby/drawn states, including host and participant views, using dedicated UI test rooms.
2. [x] Implement P0: app-local palette, illustrated hero, mobile content order, three-step explanation, invitation sign-in.
3. [x] Implement P1: decorated room header, restrained controls and participant styling, wishlist letters, intentional match reveal.
4. [x] Implement P2 after source review of the earlier screens: chat, empty/error states, footer polish.
5. [ ] Verify at 320, 390, 768, and 1280 px in light/dark themes. At 390 × 844, the homepage's main action must appear without scrolling; larger text/zoom must remain usable even when it requires scrolling. Ensure no horizontal overflow and sufficient usable room for forms.
6. [ ] Verify reduced motion, keyboard navigation, visible focus, text contrast, accessible reveal/hide state, touch targets, and dialog/sheet scrolling. Artwork must not obscure inputs, long names, controls, or messages.
7. [ ] Exercise lobby, scheduled draw, drawn/hidden match, explicit reveal/hide, empty/populated wishlists, participant arrival, empty/populated chat, and unavailable-room recovery. Preserve pair-sharing consent behavior.
8. [x] Run `pnpm --filter=secret-santa typecheck`, `pnpm --filter=secret-santa lint`, and `pnpm --filter=secret-santa build`. Use existing relevant tests for behavior touched; do not add tests that merely mirror decorative markup. Review the diff to ensure existing work and other apps are preserved.

## What is needed from the user

Nothing is required for the implemented UI fixes. Run `pnpm --filter=secret-santa dev` from the workspace root and open `http://localhost:3024` for local review. The optional backend integration suite needs `SECRET_SANTA_TEST_CONVEX_URL` pointing at a development deployment; no credentials need to be shared.

## What next

Finish the remaining full accessibility, theme/viewport matrix, and scheduled-draw/backend regression checks in steps 5–7. The specific follow-up UI checks recorded below passed. Keep this plan ongoing until the broader checklist passes; then move it into `done/` and update the index. The user has authorized committing, pushing, and deploying the frontend after release checks pass.

## Implementation and verification — 09-12-2026

- Two parallel implementation tasks ran on the requested provider `codex_e3789823-6137-405d-8db1-0aa2b4a98e39` using `gpt-6.1-sol`: homepage/sign-in and wishlist/match reveal. The primary agent integrated the app-local theme, original SVG artwork, room entrance/header, controls, participants, status, chat, and footer.
- Added original tree-and-gifts, gift, sealed-envelope, and greenery artwork under `components/atoms/`; removed the unused floating-emoji/aurora styling. No dependencies, backend code, or shared packages changed.
- Match reveal starts hidden, opens only from an explicit button, reveals content immediately, celebrates only the first reveal for the mounted assignment, and supports hiding again. Reduced motion disables the envelope/star animation and transitions.
- `pnpm build` passed before pushing the plan (12 cached workspace builds). The integrated Secret Santa typecheck, lint, and production build passed. `pnpm --filter=secret-santa test` passed 5 offline tests; 10 integration tests skipped because `SECRET_SANTA_TEST_CONVEX_URL` was not set.
- Computed contrast checks passed for the selected body, muted, and primary text pairs in both themes, and ivory hero text on cranberry (lowest checked pair: 5.41:1). Browser checks of actual controls and state combinations remain with the user.
- Browser verification and the development server were left to the user as requested. No backend mutations, account creation, room creation, deployment, or implementation commit/push was performed.

## UI follow-ups and browser verification — 09-12-2026

- Continued browser testing at the user's request, using dedicated UI review rooms and guest profiles through the normal application flow. Created a test room, joined as a second participant, and ran its initial draw. Added and removed temporary wishlist items; these additions were cleaned up.
- Simplified sign-in by removing the large invitation heading and “Come on in.” Renamed the editor to “My Wishlist,” the match card to “Your Christmas secret,” and the floating chat to “Inbox.” Removed the extra withdrawal explanation from the pairing-consent description.
- Replaced the custom Google button with unmodified light/dark PNG artwork from [Google's official asset bundle](https://developers.google.com/static/identity/images/signin-assets.zip), preserving its proportions and built-in font/logo. Styling follows the [Google branding guidance](https://developers.google.com/identity/branding-guidelines); the existing OAuth action is unchanged. Google account authentication itself was not exercised.
- Scoped stronger dark navbar control surfaces, borders, active state, and keyboard focus to this app. Browser-computed icon contrast was 12.20:1 for default controls and 7.42:1 for active snowfall; borders against the cranberry navbar were 3.49:1. Portaled appearance dialogs retain their own theme.
- Made Reset full width to align with Redraw in host controls, using the same button height and spacing.
- Inbox uses Animate UI's sliding tab indicator while retaining both conversation panels, queries, pagination, and scroll viewports while open. Inactive panels are invisible and inert; only the active panel receives the read cursor. Eight repeated browser switches showed no loading flash or panel-height change. Draft text and the textarea DOM instance survived switching. A focused Node check confirmed only the active conversation marks messages read.
- Tab switches now fade each retained conversation, including its input and Send button, together over 150 ms. Native opacity/visibility transitions replace the default panel blur animation; outgoing controls become inert immediately, and reduced motion switches instantly. This follow-up was checked with lint, typecheck, and formatting; it was not rechecked in the browser.
- Verified Inbox fits 320, 390, 768, and 1280 px viewports without page overflow. Its trigger is portaled to the body and remains clickable above the footer. Verified the participant wishlist dialog is fixed and stays inside a 320 × 568 viewport when opened from a page scrolled over 1600 px. The calendar stays within that viewport and scrolls internally when constrained.
- Verified wishlist additions return focus to Name. Removing an item moves keyboard focus to its neighbor; removing the last item focuses “My Wishlist.” Wishlist rows and their empty state animate on insertion/removal. Rapid reveal → hide → reveal opens the envelope without replaying the first-reveal celebration.
- The simplified sign-in screen fits 320, 390, 768, and 1280 px widths without horizontal overflow. Checked the Google artwork in light/dark styles. The wider app/theme/accessibility matrix remains listed above; intermittent preview frame failures prevented treating every visual measurement as a completed matrix check.
- Final Secret Santa typecheck, lint, and production build passed. Web typecheck passed for the existing shared UI edits. The test suite passed 5 offline tests and skipped 10 integration tests because `SECRET_SANTA_TEST_CONVEX_URL` is unset. No dependency, backend source, deployment, commit, or push changes were made in this continuation.

## Production release validation — 09-12-2026

- The user authorized commit, push, and deployment after successful checks. The local `main` branch matched `origin/main` before release.
- Full `pnpm build` passed all 12 Next.js apps. Secret Santa lint, focused shared-control ESLint checks, web typecheck, formatting, and diff checks passed. Five offline tests passed; ten backend integration tests remain skipped without a development test URL.
- An independent GPT-6.2 Sol review found a font-variable scope issue: `--santa-display` was defined on the root while the Next font variable was on the body. Moved the font variable class to `html` so both display and body fonts resolve correctly. No other release blockers were found. Inbox recipient-name behavior is unchanged from the previous implementation.
- Netlify dry-run selects `secret-santa-0` (`e8482a6f-da1f-46a7-a459-eda2ae378c2d`) and production `https://secret-santa.buildio.pro`, with the configured production Convex URL. Hosted builds were confirmed stopped and remain stopped. Publish with `pnpm deploy:secret-santa`; do not use `--with-convex` for this frontend-only release.

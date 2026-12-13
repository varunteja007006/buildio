---
model: gpt-6.1-sol
last-updated: 13-12-2026
user: varun
---

# SoWork move-in reference

Observed URL: https://app.sowork.com/movein. Public guided tour; no account or office was created. Research only; no Floorly implementation changes.

## Captures

- `sowork-movein-desktop-13-12-2026.png`: welcome, 1440×900.
- `sowork-movein-mobile-13-12-2026.png`: welcome, 390×844 CSS viewport (desktop browser user agent).
- `sowork-movein-step-02` through `step-11`, suffix `-desktop-13-12-2026.png`: dedicated desk, presence, company overview, search introduction, search results, wave prompt, walking to teammate, spontaneous meeting, scheduled meeting, meeting features.
- `sowork-movein-step-02` through `step-04`, suffix `-mobile-13-12-2026.png`: corresponding mobile viewport layouts.
- `sowork-movein-step-12-desktop-13-12-2026.png`: meeting-style tour copy over office scene; captured during transition. A functioning full-screen meeting interface was not established.

## Observed patterns

Desktop has a roughly 320px white sidebar and a dominant colorful isometric office canvas. Logo and slim lavender progress bar sit at the top, concise step copy near the middle, and step count at bottom. Small uppercase violet eyebrow, bold dark heading, rounded sans-serif body text, generous whitespace. One full-width violet primary button; quieter Back and Skip tour controls.

Office artwork uses desks, meeting rooms, plants, rugs, outdoor areas, and cartoon human avatars. Dark pill labels identify You and Jane with green presence dots. This provides spatial context before asking for setup. No avatar customization screen was observed.

Mobile moves instructions above a vertically cropped office scene, with Skip tour and count at top right; the welcome capture says 1/13 versus desktop 1/14. The welcome eyebrow/logo are absent in that mobile capture. Buttons remain wide and accessible within the viewport.

The tour progresses from Start the tour to Next with Back/Skip options. Later demo overlays show meeting cards and teammate statuses, a search dialog with keyboard hints, Wave and Go to Wendy controls, and a scheduled Join Meeting card. We used tour navigation only; these are illustrated public demo states, not verified live collaboration features. Tour copy claims AI summaries/transcripts/recordings; those capabilities were not tested.

## Adaptations for Floorly

1. Show a populated sample office beside onboarding copy so the product is understandable before registration.
2. Use a persistent, narrow instruction rail on desktop and a compact top card on mobile, preserving useful scene height.
3. Introduce one concept per step: your desk, teammate presence, find someone, wave, then meet. Keep Back and Skip available.
4. Pair avatar labels with status dots and text, then offer searchable people/meeting overlays without leaving the office.
5. Use restrained violet actions and neutral typography around Floorly's own office artwork; maintain a clearly visible primary action and progress count.

## Blockers and limits

Shared T3 preview screenshot capture failed twice: “The browser is not producing screenshot frames.” Switched to existing local Playwright/headless Chromium for actual PNG captures; no dependencies were installed. The owned preview tab and fallback browsers were closed. Network-idle navigation timed out; DOM-content-loaded navigation succeeded.

Captured steps 1–12. Subsequent Next attempts remained at 12/14 during the observed transition; steps 13–14 and final signup were not observed. No sign-in gate was encountered in the captured tour. No credentials, terms acceptance, signup submission, workspace creation, or paid trial actions were used.

## What is needed from user

Nothing for these references. Inspect later account-only setup manually if that becomes necessary; no credentials are needed for the captured public tour.

## What next

Review the screenshots and choose which spatial onboarding patterns fit Floorly before implementing a redesign.

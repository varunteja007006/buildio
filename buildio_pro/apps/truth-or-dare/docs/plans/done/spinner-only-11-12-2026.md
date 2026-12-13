---
model: gpt-6.1-sol
last-updated: 11-12-2026
user: varun
---

# Keep the bottle spinner

User screenshots identify the prompt card, mood/pack selector, numbered instructions, and house-rule sections for removal.

- [x] Remove those sections, their unused components/data/styles, and the now-unused How to play link.
- [x] Center the bottle and retain arbitrary stopping angles, repeated spins, round count, sharing, and More Apps.
- [x] Update privacy/terms, README, metadata, and social image to match the spinner-only app.
- [x] Verify the simplified layout and publish to the existing Netlify site.

No backend, dependencies, or shared UI changes are required.

Published to https://buildio-truth-or-dare.netlify.app with deploy `6b1c210d9611183f1bc5a334`. Zero-warning ESLint, typecheck, both direction tests, and the static build passed. Browser checks passed locally and in production: removed sections stay absent after repeated spins, the bottle stops at arbitrary angles, keyboard/reduced-motion controls and round counts work, the spinner is centered with no overflow from 320px to 1440px, and footer/legal navigation works without runtime errors.

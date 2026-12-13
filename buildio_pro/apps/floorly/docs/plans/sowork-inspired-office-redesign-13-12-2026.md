---
model: gpt-6.3-astra
last-updated: 13-12-2026
user: varun
---

# Floorly office and guided entry

Status is ongoing pending live acceptance. The first release combines the
[reference study](../knowledge-base/sowork-movein-reference-13-12-2026.md)
into one interactive office and three optional steps. Visitors can walk from
the first screen. Tour progress lasts only for the mounted session.

## Implemented and verified locally

- [x] Draw the desk cluster, huddle table, lounge, welcome rug, plants and avatars
      with [original Phaser art](../knowledge-base/office-art-13-12-2026.md).
- [x] Project ground positions at the rendering boundary. Invert screen directions,
      normalize speed and preserve collision, spawn, area and voice contracts.
- [x] Follow the local player on resize. Keep labels above scenery, highlight You
      and disable remote smoothing for reduced motion.
- [x] Introduce the office, walking and nearby voice in a desktop rail or mobile
      card. Support Back, Skip and Replay. Label samples and isolate the demo
      from live membership, chat and media.
- [x] Keep the account panel, lobby, profile, create/join and explicit voice
      controls. Show the live area and switch People/Chat on narrow screens.
- [x] Pass Floorly lint, typecheck, production build and seven tests including
      projection, input, client/server map parity and voice falloff.
- [x] Run the Chromium demo smoke test against the existing development server.
      Check movement, tour navigation, single canvas, touch and layout at
      1440×900, 1024×768, 768×1024 and 390×844.

## What is needed from user

- [ ] Complete Google sign-in and test two accounts in separate browsers.
      Create and join an office, verify profiles, chat, real presence and leave.
      Check outsider denial with a nonmember.
- [ ] Join voice explicitly on both devices. Check mute, resume, distance,
      crossing areas, reconnect and microphone release after leaving.
      Track these checks with the [MVP](floorly-mvp-13-12-2026.md).

## What next

- [ ] Check label overlap in crowded rooms, multi-tab cleanup and frame pacing
      at 1, 10 and 24 people. Static avatars and simple object depth can overlap.
- [ ] Consider walking frames, persistent tour completion and additional artwork
      only after testing the current interaction. Private calls, video, editing
      and scheduled meetings remain outside this slice.
- [ ] Plan hosting, production backend, allowed origins, OAuth redirects and
      directory entry separately. Floorly has no production site mapping.

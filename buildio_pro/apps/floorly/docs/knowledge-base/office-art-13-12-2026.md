---
model: gpt-6.1-sol
last-updated: 13-12-2026
user: varun
---

# Floorly office artwork

The shipped scene uses original Phaser graphics in `lib/game/draw-office.ts` and
`lib/game/avatar.ts`. Furniture takes its dimensions from the collision map.
No external sprites, textures, fonts or models were added. The SoWork captures
remain research references and are never loaded by the app.

## Asset review

[RatMoleRat’s Isometric Furniture](https://opengameart.org/content/isometric-furniture)
uses 64×32 tiles and includes a bed, cabinet, table and chairs. The author lists
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), permitting copying,
modification, redistribution and commercial use without required attribution.
[Kenney’s Isometric Tiles Buildings](https://kenney.nl/assets/isometric-tiles-buildings)
also lists CC0 and covers city buildings. Neither supplies the full office
interior at Floorly’s footprints. Neither was imported or modified.

[Kenney's Furniture Kit](https://opengameart.org/content/furniture-kit) is a
stronger candidate for a later interior-art upgrade: its author-provided listing
includes furniture models plus already-rendered isometric sprites in four angles
and top-down renders, under CC0. Attribution is optional according to the listing.
It is not bundled in this version. Check sprite scale, foot anchors and collision
footprints before replacing procedural furniture; using its existing 2D renders
does not require Blender.

## What is needed from user

Nothing. Procedural art needs no separate tools, downloads or attribution.

## What next

If detailed directional sprites become necessary, optionally model them in
Blender and render transparent orthographic frames with matching 2:1 ground
axes and foot anchors. Ship only the resulting sprite atlas to Phaser.

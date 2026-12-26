---
model: GLM 5.3 Flash (vercel/zai/glm-5.3-flash)
last-updated: 25-12-2026
user: varunteja
---

# Modernize Scribble's create/join room flow

- [x] Replace scribble's custom create/join forms with the shared `@workspace/game-ui` flow used by Secret Santa: `RoomCreationProvider`, `JoinRoomForm`, and the hero-lobby layout in `components/room.tsx`, keeping scribble's theme and copy.
- [x] Replace the `api.scribbleRooms.recentRooms` custom room list with the shared `rooms.listJoinedRooms` + `rooms.getUserRooms` merge, deduplicated, newest first, rendered with `RoomLineItem` (Join button + copy code) and a themed empty state in `components/room-list.tsx`. No Convex changes were needed: both queries already support `app: "scribble"` with existing indexes.
- [x] Extend the shared `useJoinRoom` hook so scribble joins are navigation-based (scribble enrolls members on room entry; `rooms.joinRoom` stays disabled for scribble). Room codes are linked in canonical uppercase form. Secret Santa and Poker Planner behavior is unchanged.
- [x] Show the shared "becomes the new room name" hint for scribble so the room-not-found → create fallback in `JoinRoomForm` is discoverable.
- [x] Align the sign-in/guest gate with Secret Santa: new `components/sign-in.tsx` (shared `RoomSignInCard` + `GoogleAccess`, returns to the opened URL) and `components/room-entry-status.tsx`; rewrite `app/rooms/layout.tsx` and `[roomCode]/page.tsx` entry states around them.
- [x] Add scribble-themed illustrations in `components/atoms/sketch-art.tsx` (reusing the landing page's cat doodle and palette).
- [x] Verify: `pnpm --filter=scribble typecheck`, `lint`, and `build` pass; secret-santa, poker-planner, and game-ui lint/typecheck unaffected.
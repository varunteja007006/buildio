"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { useQuery } from "convex/react";

import { PencilDoodle } from "@/components/atoms/sketch-art";
import { RoomCard } from "@/components/room-card";

export function RoomList() {
  const { userToken } = useUserStore();
  const joinedRooms = useQuery(
    api.rooms.listJoinedRooms,
    userToken ? { app: "scribble", userToken } : "skip",
  );

  const createdRooms = useQuery(
    api.rooms.getUserRooms,
    userToken ? { app: "scribble", userToken } : "skip",
  );

  if (!userToken) {
    return null;
  }

  if (!joinedRooms?.success && !createdRooms?.success) {
    return null;
  }

  const rooms = Array.from(
    new Map(
      [...(joinedRooms?.rooms ?? []), ...(createdRooms?.rooms ?? [])].map(
        (room) => [room._id, room],
      ),
    ).values(),
  ).sort((a, b) => b.created_at - a.created_at);

  return (
    <section aria-label="Your scribble rooms">
      <div className="flex items-center justify-between gap-4 border-b pb-3">
        <h2 className="font-[family-name:var(--font-playpen)] text-2xl font-semibold tracking-tight text-primary sm:text-[1.65rem]">
          Your scribble rooms
        </h2>
        {rooms.length > 0 && (
          <span className="shrink-0 rounded-full border bg-card px-2.5 py-1 text-xs font-bold text-muted-foreground">
            {rooms.length} {rooms.length === 1 ? "room" : "rooms"}
          </span>
        )}
      </div>

      {rooms.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-2xl border bg-card px-6 py-10 text-center">
          <PencilDoodle className="mb-3 size-20" />
          <p className="font-semibold">Your next masterpiece starts here.</p>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Join or create your first room above. Your recent scribble rooms
            will be waiting here when you return.
          </p>
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {rooms.map((room, index) => (
            <RoomCard
              key={room._id}
              label={room.room_name}
              roomCode={room.room_code}
              createdAt={room.created_at}
              style={{ animationDelay: `${index * 75}ms` }}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
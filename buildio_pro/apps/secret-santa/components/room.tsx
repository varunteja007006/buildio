"use client";

import { JoinRoomForm } from "@workspace/game-ui/components/join-room-form";
import { RoomLineItem } from "@workspace/game-ui/components/room-list-item";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { useQuery } from "convex/react";

import {
  EnvelopeIllustration,
  GiftIllustration,
} from "@/components/atoms/festive-art";

export function Room() {
  return (
    <div className="min-h-[calc(100vh-10rem)] space-y-10 p-2 md:p-8">
      <div className="grid items-center gap-6 rounded-2xl border bg-card p-5 sm:p-8 md:grid-cols-[1fr_auto]">
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-primary">
            Let the giving begin
          </p>
          <h1 className="mt-3 font-[family-name:var(--santa-display)] text-3xl tracking-tight sm:text-4xl">
            A room for your favourite people.
          </h1>
          <p className="mt-3 mb-6 max-w-lg text-sm leading-relaxed text-muted-foreground">
            Have an invitation? Enter your room code. If it isn’t found, you’ll
            have the option to create a new room.
          </p>
          <JoinRoomForm />
        </div>
        <EnvelopeIllustration className="hidden w-52 md:block" />
      </div>

      <div className="mt-10 flex flex-col gap-2">
        <h2 className="mb-3 font-[family-name:var(--santa-display)] text-2xl text-primary">
          Your Christmas gatherings
        </h2>
        <RoomList />
      </div>
    </div>
  );
}

function RoomList() {
  const { userToken } = useUserStore();
  const joinedRooms = useQuery(
    api.rooms.listJoinedRooms,
    userToken ? { app: "santa", userToken } : "skip",
  );

  const createdRooms = useQuery(
    api.rooms.getUserRooms,
    userToken ? { app: "santa", userToken } : "skip",
  );

  if (!userToken) {
    return null;
  }

  if (!joinedRooms?.success && !createdRooms?.success) {
    return null;
  }

  const joinedRoomsList = joinedRooms?.rooms ?? [];
  const createdRoomsList = createdRooms?.rooms ?? [];
  const rooms = Array.from(
    new Map(
      [...joinedRoomsList, ...createdRoomsList].map((room) => [room._id, room]),
    ).values(),
  );

  if (rooms.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed p-8 text-center">
        <GiftIllustration className="mb-3 size-20" />
        <p className="font-semibold">Your next tradition starts here.</p>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Join or create your first room above. Your recent exchanges will be
          waiting here when you return.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-row flex-wrap gap-4 [&>div]:min-w-0 [&>div]:flex-col [&>div]:items-start [&>div]:rounded-2xl [&>div]:border-primary/25 [&>div]:bg-card [&>div>p]:min-w-0 [&>div>p]:wrap-anywhere [&>div>p]:font-[family-name:var(--santa-display)] [&>div>div]:shrink-0 sm:[&>div]:flex-row sm:[&>div>p]:flex-1">
      {rooms.map((room, index) => (
        <RoomLineItem
          key={room._id}
          label={room.room_name}
          roomCode={room.room_code}
          style={{ animationDelay: `${index * 75}ms` }}
        />
      ))}
    </div>
  );
}

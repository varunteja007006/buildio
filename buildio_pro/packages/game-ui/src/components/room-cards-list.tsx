"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { cn } from "@workspace/ui/lib/utils";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";

import { useRoomConfig } from "../lib/room-config";
import { useUserStore } from "../lib/store/user.store";
import { RoomCard } from "./room-card";

/**
 * "Your rooms" section for room games: a titled, count-badged list of the
 * user's joined and created rooms as RoomCards (newest first), plus a themed
 * empty state. The app and route prefix come from RoomConfigProvider; apps
 * only supply the copy, fonts, and empty-state illustration.
 */
export function RoomCardsList({
  title,
  titleClassName,
  emptyIllustration,
  emptyTitle,
  emptyCopy,
  labelClassName,
  joinButtonClassName,
}: Readonly<{
  title: string;
  /** Extra classes for the heading, e.g. the app's display font. */
  titleClassName?: string;
  /** Illustration shown above the empty-state copy. */
  emptyIllustration?: ReactNode;
  emptyTitle: string;
  emptyCopy: string;
  labelClassName?: string;
  joinButtonClassName?: string;
}>) {
  const { app } = useRoomConfig();
  const { userToken } = useUserStore();
  const joinedRooms = useQuery(
    api.rooms.listJoinedRooms,
    userToken ? { app, userToken } : "skip",
  );
  const createdRooms = useQuery(
    api.rooms.getUserRooms,
    userToken ? { app, userToken } : "skip",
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
    <section aria-label={title}>
      <div className="flex items-center justify-between gap-4 border-b pb-3">
        <h2
          className={cn(
            "text-2xl font-semibold tracking-tight text-primary sm:text-[1.65rem]",
            titleClassName,
          )}
        >
          {title}
        </h2>
        {rooms.length > 0 && (
          <span className="shrink-0 rounded-full border bg-card px-2.5 py-1 text-xs font-bold text-muted-foreground">
            {rooms.length} {rooms.length === 1 ? "room" : "rooms"}
          </span>
        )}
      </div>

      {rooms.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-2xl border bg-card px-6 py-10 text-center">
          {emptyIllustration}
          <p className="font-semibold">{emptyTitle}</p>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            {emptyCopy}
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
              labelClassName={labelClassName}
              joinButtonClassName={joinButtonClassName}
              style={{ animationDelay: `${index * 75}ms` }}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
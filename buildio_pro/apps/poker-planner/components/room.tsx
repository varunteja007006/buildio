"use client";

import { JoinRoomForm } from "@workspace/game-ui/components/join-room-form";
import { RoomCreationProvider } from "@workspace/game-ui/components/room-creation-provider";
import { RoomLineItem } from "@workspace/game-ui/components/room-list-item";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Sprout } from "lucide-react";
import Image from "next/image";

import styles from "./room.module.css";

export function Room() {
  return (
    <RoomCreationProvider>
      <RoomLobby />
    </RoomCreationProvider>
  );
}

function RoomLobby() {
  return (
    <div className="mx-auto min-h-[calc(100vh-10rem)] w-full max-w-full p-2 md:max-w-[80%] md:p-8">
      <section className={styles.welcome}>
        <div className="min-w-0">
          <h1 className={styles.title}>Create or join a planning room</h1>
          <p className={styles.intro}>
            Enter a room code to join your team. To start a room, enter a name
            and choose Create room when no match is found.
          </p>
          <div className={styles.formWrap}>
            <JoinRoomForm />
          </div>
        </div>
        <Image
          className={styles.invitation}
          src="/images/poker-lobby-invitation.webp"
          alt=""
          width={520}
          height={450}
          sizes="208px"
        />
      </section>

      <section className={styles.recent}>
        <h2 className={styles.recentTitle}>
          Recent rooms <Sprout aria-hidden="true" className={styles.sprout} />
        </h2>
        <RoomList />
      </section>
    </div>
  );
}

function RoomList() {
  const { userToken } = useUserStore();
  const joinedRooms = useQuery(
    api.rooms.listJoinedRooms,
    userToken ? { app: "poker", userToken } : "skip",
  );
  const createdRooms = useQuery(
    api.rooms.getUserRooms,
    userToken ? { app: "poker", userToken } : "skip",
  );

  if (joinedRooms === undefined || createdRooms === undefined) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Loading your rooms…
      </p>
    );
  }

  // Convex returns joined rooms oldest first. Keep the recent ones at the top.
  const joined = [...(joinedRooms.success ? joinedRooms.rooms : [])].reverse();
  const created = createdRooms.success ? createdRooms.rooms : [];
  const rooms = Array.from(
    new Map([...joined, ...created].map((room) => [room._id, room])).values(),
  );

  if (rooms.length === 0) {
    if (!joinedRooms.success || !createdRooms.success) {
      return (
        <p role="status" className="text-sm text-muted-foreground">
          Your recent rooms are temporarily unavailable.
        </p>
      );
    }

    return (
      <div className={styles.emptyState}>
        <Image
          className={styles.table}
          src="/images/poker-lobby-table.webp"
          alt=""
          width={600}
          height={450}
          sizes="192px"
        />
        <p className={styles.emptyTitle}>No recent rooms yet</p>
        <p className={styles.emptyCopy}>
          Join or create your first room above. Your recent planning rooms will
          be ready here when you return.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border border-y border-border">
      {rooms.map((room, index) => (
        <RoomLineItem
          key={room._id}
          label={room.room_name}
          roomCode={room.room_code}
          style={{ animationDelay: `${index * 75}ms` }}
          copyButtonProps={{
            variant: "outline",
            size: "icon",
            className: "cursor-pointer rounded-md",
            tooltipText: "Copy room code",
          }}
        />
      ))}
    </ul>
  );
}

"use client";

import { JoinRoomForm } from "@workspace/game-ui/components/join-room-form";
import { RoomCardsList } from "@workspace/game-ui/components/room-cards-list";
import { RoomCreationProvider } from "@workspace/game-ui/components/room-creation-provider";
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

      <div className="mt-10">
        <RoomCardsList
          title="Recent rooms"
          emptyIllustration={
            <Image
              className="mb-3 w-40 max-w-full"
              src="/images/poker-lobby-table.webp"
              alt=""
              width={600}
              height={450}
              sizes="192px"
            />
          }
          emptyTitle="No recent rooms yet"
          emptyCopy="Join or create your first room above. Your recent planning rooms will be ready here when you return."
        />
      </div>
    </div>
  );
}
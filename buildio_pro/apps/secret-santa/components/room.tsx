"use client";

import { JoinRoomForm } from "@workspace/game-ui/components/join-room-form";
import { RoomCardsList } from "@workspace/game-ui/components/room-cards-list";
import { RoomCreationProvider } from "@workspace/game-ui/components/room-creation-provider";

import {
  EnvelopeIllustration,
  GiftIllustration,
} from "@/components/atoms/festive-art";

export function Room() {
  return (
    <RoomCreationProvider>
      <RoomLobby />
    </RoomCreationProvider>
  );
}

function RoomLobby() {
  return (
    <div className="mx-auto min-h-[calc(100vh-10rem)] w-full max-w-full space-y-10 p-2 md:max-w-[80%] md:p-8">
      <div className="grid items-center gap-6 rounded-2xl border bg-card p-5 sm:p-8 md:grid-cols-[1fr_auto]">
        <div className="min-w-0">
          <h1 className="font-[family-name:var(--santa-display)] text-3xl tracking-tight sm:text-4xl">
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

      <RoomCardsList
        title="Your Christmas gatherings"
        titleClassName="font-[family-name:var(--santa-display)]"
        labelClassName="font-[family-name:var(--santa-display)]"
        joinButtonClassName="font-[family-name:var(--santa-display)]"
        emptyIllustration={<GiftIllustration className="mb-3 size-20" />}
        emptyTitle="Your next tradition starts here."
        emptyCopy="Join or create your first room above. Your recent exchanges will be waiting here when you return."
      />
    </div>
  );
}
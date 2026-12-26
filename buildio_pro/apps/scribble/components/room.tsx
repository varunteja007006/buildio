"use client";

import { JoinRoomForm } from "@workspace/game-ui/components/join-room-form";
import { RoomCreationProvider } from "@workspace/game-ui/components/room-creation-provider";

import { SketchbookIllustration } from "@/components/atoms/sketch-art";
import { RoomList } from "@/components/room-list";

export function Room() {
  return (
    <RoomCreationProvider>
      <RoomLobby />
    </RoomCreationProvider>
  );
}

function RoomLobby() {
  return (
    <div className="min-h-[calc(100vh-10rem)] space-y-10 p-2 md:p-8">
      <section className="grid items-center gap-8 rounded-2xl border bg-card p-5 shadow-sm sm:p-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:p-12">
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-primary">
            Let the doodling begin
          </p>
          <h1 className="mt-3 font-[family-name:var(--font-playpen)] text-3xl leading-[1.12] font-bold tracking-tight sm:text-4xl lg:text-[2.65rem]">
            A canvas for your favourite people.
          </h1>
          <p className="mt-3.5 mb-7 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
            Have an invite? Enter the room code below. If no room matches,
            we’ll spin up a brand new canvas with that name.
          </p>
          <JoinRoomForm
            label="Room Code or Name"
            placeholder="e.g. AB12CD34 or Friday game night"
            showCharacterCount
            className="max-w-md"
            inputClassName="h-11 rounded-xl md:text-base"
            buttonClassName="min-h-11 rounded-xl font-[family-name:var(--font-playpen)] text-base"
          />
        </div>
        <div className="hidden justify-center md:flex">
          <SketchbookIllustration className="w-64 animate-float xl:w-72" />
        </div>
      </section>

      <RoomList />
    </div>
  );
}
"use client";

import { useCreatedRoomNavigation } from "@workspace/game-ui/hooks/use-created-room-navigation";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

export function Room() {
  const { userToken } = useUserStore();
  const router = useRouter();
  const createRoom = useMutation(api.rooms.createRoom);
  const recentRooms = useQuery(api.scribbleRooms.recentRooms, { userToken });
  const creation = useCreatedRoomNavigation();
  const pending = creation.isCreating || creation.isOpening;
  const [error, setError] = useState("");

  function handleJoin(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creation.isBlocked()) return;
    const roomCode = String(new FormData(event.currentTarget).get("roomCode"))
      .trim()
      .toUpperCase();
    if (!/^[A-Z0-9]{6,8}$/.test(roomCode)) {
      setError("Enter the 6- to 8-character room code.");
      return;
    }
    setError("");
    router.push(`/rooms/${roomCode}`);
  }

  async function handleCreate(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creation.isBlocked()) return;
    setError("");
    const roomName = String(
      new FormData(event.currentTarget).get("roomName"),
    ).trim();
    if (!creation.beginCreation()) return;
    try {
      const result = await createRoom({
        userToken,
        roomName,
        app: "scribble",
      });
      if (result.success && result.roomCode) {
        creation.openCreatedRoom(`/rooms/${result.roomCode}`);
      } else {
        setError(result.message);
      }
    } catch {
      setError("Could not create the room. Try again.");
    } finally {
      creation.finishCreation();
    }
  }

  return (
    <div className="space-y-6 p-2 md:p-8">
      <h2 className="text-2xl font-semibold">Scribble rooms</h2>
      <div className="grid divide-y divide-border rounded-2xl border bg-card xl:grid-cols-2 xl:divide-x xl:divide-y-0">
        <form className="p-5 sm:p-8" onSubmit={handleCreate}>
          <div className="w-full max-w-sm space-y-2">
            <Label htmlFor="roomName">Room name</Label>
            <Input
              id="roomName"
              name="roomName"
              maxLength={100}
              required
              placeholder="Friday game night"
            />
            <Button className="w-full" type="submit" disabled={pending}>
              {creation.isOpening
                ? "Opening…"
                : creation.isCreating
                  ? "Creating…"
                  : "Create room"}
            </Button>
          </div>
        </form>
        <form className="p-5 sm:p-8" onSubmit={handleJoin}>
          <div className="w-full max-w-sm space-y-2">
            <Label htmlFor="roomCode">Room code</Label>
            <Input
              id="roomCode"
              name="roomCode"
              maxLength={8}
              autoCapitalize="characters"
              autoComplete="off"
              required
              placeholder="AB12CD34"
            />
            <Button
              className="w-full"
              type="submit"
              variant="outline"
              disabled={pending}
            >
              Join room
            </Button>
          </div>
        </form>
      </div>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {recentRooms && recentRooms.length > 0 && (
        <section aria-labelledby="recent-rooms">
          <h3 className="mb-2 font-semibold" id="recent-rooms">
            Recent rooms
          </h3>
          <ul className="divide-y divide-border border-y border-border">
            {recentRooms.map((room) => (
              <li key={room.code}>
                <Link
                  href={`/rooms/${room.code}`}
                  aria-disabled={pending || undefined}
                  onClick={(event) => {
                    if (creation.isBlocked()) event.preventDefault();
                  }}
                  className="flex items-center justify-between gap-3 px-1 py-3 hover:bg-muted"
                >
                  <span className="min-w-0 wrap-break-word">
                    {room.name || "Scribble room"}
                  </span>
                  <span className="font-mono text-sm text-muted-foreground">
                    {room.code}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

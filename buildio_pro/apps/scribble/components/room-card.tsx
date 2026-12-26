"use client";

import { CopyBtn } from "@workspace/game-ui/components/atoms/copy-btn";
import { useRoomCreation } from "@workspace/game-ui/components/room-creation-provider";
import { useJoinRoom } from "@workspace/game-ui/hooks/use-join-room";
import { Button } from "@workspace/ui/components/button";
import { Copy } from "lucide-react";
import type { CSSProperties } from "react";

import { formatCreatedLabel } from "@/lib/relative-time";

const displayFont = "font-[family-name:var(--font-playpen)]";

/**
 * One room as a white rounded card: name, mono code pill with copy, a
 * "Created …" line, and Join / copy-invite-link actions.
 */
export function RoomCard({
  label,
  roomCode,
  createdAt,
  style,
}: Readonly<{
  label: string;
  roomCode: string;
  createdAt: number;
  style?: CSSProperties;
}>) {
  const { joinRoom, isJoining } = useJoinRoom();
  const creation = useRoomCreation();
  const inviteUrl =
    typeof window === "undefined"
      ? `/rooms/${roomCode}`
      : `${window.location.origin}/rooms/${roomCode}`;

  const handleJoin = async () => {
    if (creation?.isBlocked()) return;
    await joinRoom(roomCode);
  };

  return (
    <li
      style={style}
      className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-sm motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500 motion-safe:fill-mode-backwards sm:p-5"
    >
      <div className="min-w-0">
        <p className="truncate font-bold">{label}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
          <CopyBtn
            text={roomCode}
            tooltipText="Copy room code"
            variant="outline"
            size="xs"
            className="cursor-pointer gap-1 rounded-md px-1.5 font-mono text-[11px] font-bold tracking-wider"
          >
            {roomCode}
            <Copy className="size-3 opacity-60" />
          </CopyBtn>
          <span>Created {formatCreatedLabel(createdAt)}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          onClick={handleJoin}
          disabled={isJoining || creation?.isCreating || creation?.isOpening}
          className={`cursor-pointer rounded-xl ${displayFont}`}
        >
          {isJoining ? "Joining..." : "Join"}
        </Button>
        <CopyBtn
          text={inviteUrl}
          tooltipText="Copy invite link"
          variant="outline"
          size="icon"
          aria-label={`Copy invite link for ${label}`}
          className="cursor-pointer rounded-xl"
        />
      </div>
    </li>
  );
}
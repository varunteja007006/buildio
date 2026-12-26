"use client";

import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { Copy } from "lucide-react";
import type { CSSProperties } from "react";

import { useJoinRoom } from "../hooks/use-join-room";
import { formatCreatedLabel } from "../lib/relative-time";
import { useRoomConfig } from "../lib/room-config";
import { CopyBtn } from "./atoms/copy-btn";
import { useRoomCreation } from "./room-creation-provider";

/**
 * One room as a white rounded card: name, mono code pill with copy, a
 * "Created …" line, and Join / copy-invite-link actions. The invite link
 * targets the app's room route from RoomConfigProvider.
 */
export function RoomCard({
  label,
  roomCode,
  createdAt,
  labelClassName,
  joinButtonClassName,
  style,
}: Readonly<{
  label: string;
  roomCode: string;
  createdAt: number;
  /** Extra classes for the room name, e.g. the app's display font. */
  labelClassName?: string;
  /** Extra classes for the Join button, e.g. the app's display font. */
  joinButtonClassName?: string;
  style?: CSSProperties;
}>) {
  const { joinRoom, isJoining } = useJoinRoom();
  const { basePath } = useRoomConfig();
  const creation = useRoomCreation();
  const inviteUrl =
    typeof window === "undefined"
      ? `/${basePath}/${roomCode}`
      : `${window.location.origin}/${basePath}/${roomCode}`;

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
        <p className={cn("truncate font-bold", labelClassName)}>{label}</p>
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
          className={cn("cursor-pointer rounded-xl", joinButtonClassName)}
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
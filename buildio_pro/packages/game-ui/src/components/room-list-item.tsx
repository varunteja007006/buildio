import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { Users } from "lucide-react";
import type { ComponentProps, CSSProperties } from "react";

import { useJoinRoom } from "../hooks/use-join-room";
import { CopyBtn } from "./atoms/copy-btn";
import { useRoomCreation } from "./room-creation-provider";

export function RoomListItem({
  label,
  roomCode,
  isNew,
}: Readonly<{
  label: string;
  roomCode: string;
  isNew?: boolean;
}>) {
  const { joinRoom, isJoining } = useJoinRoom();

  const creation = useRoomCreation();

  const handleJoin = async () => {
    if (creation?.isBlocked()) return;
    await joinRoom(roomCode);
  };

  return (
    <div className="bg-secondary/10 border-2 border-primary flex max-w-xl flex-col items-center justify-between gap-2 rounded p-2">
      <div className="flex flex-row items-center justify-between gap-2">
        <Users className="size-5" />
        {label}
        {isNew && (
          <Badge variant="secondary" className="text-secondary-foreground">
            New
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button
          onClick={handleJoin}
          variant={"default"}
          className="cursor-pointer"
          disabled={isJoining || creation?.isCreating || creation?.isOpening}
        >
          {isJoining ? "Joining..." : "Join"}
        </Button>
        <CopyBtn text={roomCode} tooltipText="Copy Room Code" />
      </div>
    </div>
  );
}

export function RoomLineItem({
  label,
  roomCode,
  isNew,
  style,
  copyButtonProps,
}: Readonly<{
  label: string;
  roomCode: string;
  isNew?: boolean;
  style?: CSSProperties;
  copyButtonProps?: Pick<
    ComponentProps<typeof CopyBtn>,
    "variant" | "size" | "className" | "tooltipText"
  >;
}>) {
  const { joinRoom, isJoining } = useJoinRoom();

  const creation = useRoomCreation();

  const handleJoin = async () => {
    if (creation?.isBlocked()) return;
    await joinRoom(roomCode);
  };

  return (
    <li
      style={style}
      className="flex items-center gap-3 py-3 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500 motion-safe:fill-mode-backwards"
    >
      <p className="min-w-0 flex-1 wrap-anywhere font-semibold">{label}</p>

      {isNew && (
        <Badge variant="secondary" className="text-secondary-foreground">
          New
        </Badge>
      )}

      <div className="flex shrink-0 items-center gap-2">
        <Button
          onClick={handleJoin}
          variant={"default"}
          className="cursor-pointer rounded"
          disabled={isJoining || creation?.isCreating || creation?.isOpening}
        >
          {isJoining ? "Joining..." : "Join"}
        </Button>
        <CopyBtn
          text={roomCode}
          className={cn("rounded cursor-pointer", copyButtonProps?.className)}
          variant={copyButtonProps?.variant}
          size={copyButtonProps?.size}
          aria-label="Copy room code"
          tooltipText={copyButtonProps?.tooltipText ?? "Copy Room Code"}
        />
      </div>
    </li>
  );
}

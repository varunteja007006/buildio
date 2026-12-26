import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Users } from "lucide-react";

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
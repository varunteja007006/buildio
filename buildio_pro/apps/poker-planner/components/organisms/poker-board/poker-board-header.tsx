import { CopyBtn } from "@workspace/game-ui/components/atoms/copy-btn";
import { ShareBtn } from "@workspace/game-ui/components/atoms/share-btn";
import { Button } from "@workspace/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { cn } from "@workspace/ui/lib/utils";
import { Copy, LogOut } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { DeleteRoomAction } from "./delete-room-action";
import styles from "./poker-heading.module.css";

export function PokerBoardHeader({
  roomName,
  isHost,
  // muted,
  // onToggleMuted,
}: {
  roomName?: string;
  isHost?: boolean;
  // muted: boolean;
  // onToggleMuted: () => void;
}) {
  const params = useParams<{ roomCode: string }>();
  const roomCode = params?.roomCode ?? "";
  const title = roomName || "Poker room";

  return (
    <header
      className={cn(
        styles.header,
        "flex w-full min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-5 shadow-sm sm:px-5 sm:py-6",
      )}
    >
      <div className="min-w-0 flex-1 basis-40 sm:basis-48">
        <h1
          className={cn(
            styles.title,
            "flex min-w-0 items-center gap-2 text-xl leading-tight sm:text-2xl",
          )}
        >
          <span aria-hidden="true" className={styles.star}>
            ✳
          </span>
          <span className="min-w-0 wrap-anywhere">{title}</span>
        </h1>
      </div>
      {/* Sound toggle temporarily disabled.
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label={muted ? "Unmute sounds" : "Mute sounds"}
        aria-pressed={!muted}
        onClick={onToggleMuted}
      >
        {muted ? <VolumeX /> : <Volume2 />}
      </Button>
      */}

      <div
        className={cn(
          styles.actions,
          "ml-auto hidden max-w-full flex-wrap items-center justify-end gap-2 sm:flex",
        )}
      >
        {isHost ? <DeleteRoomAction /> : null}
        <LeaveRoomAction />
        <CopyBtn
          variant="outline"
          text={roomCode}
          aria-label="Copy room code"
          tooltipText="Copy room code"
        >
          <Copy aria-hidden="true" />
          <span>Copy Room Code</span>
        </CopyBtn>
        <ShareBtn
          size="default"
          variant="outline"
          aria-label="Share room"
          tooltipText="Share room"
        >
          Share
        </ShareBtn>
      </div>

      <div
        className={cn(
          styles.actions,
          "ml-auto flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:hidden",
        )}
      >
        <CopyBtn
          variant="outline"
          size="icon-lg"
          text={roomCode}
          aria-label="Copy room code"
          tooltipText="Copy room code"
        >
          <Copy aria-hidden="true" />
        </CopyBtn>
        <ShareBtn
          size="icon-lg"
          variant="outline"
          aria-label="Share room"
          tooltipText="Share room"
        />
        {isHost ? <DeleteRoomAction iconOnly /> : null}
        <LeaveRoomAction iconOnly />
      </div>
    </header>
  );
}

function LeaveRoomAction({ iconOnly = false }: { iconOnly?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="outline"
            size={iconOnly ? "icon-lg" : "default"}
            aria-label="Leave room"
            className={cn(styles.leave, "cursor-pointer")}
            render={<Link href="/room" />}
            nativeButton={false}
          >
            <LogOut aria-hidden="true" />
            {!iconOnly && "Leave Room"}
          </Button>
        }
      />
      <TooltipContent>Leave room</TooltipContent>
    </Tooltip>
  );
}

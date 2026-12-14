import { CopyBtn } from "@workspace/game-ui/components/atoms/copy-btn";
import { ShareBtn } from "@workspace/game-ui/components/atoms/share-btn";
import { Button } from "@workspace/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { shareLink } from "@workspace/ui/lib/share";
import { ArrowLeft, Copy, Menu } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";

export function PokerBoardHeader({
  roomName,
  // muted,
  // onToggleMuted,
}: {
  roomName?: string;
  // muted: boolean;
  // onToggleMuted: () => void;
}) {
  const params = useParams<{ roomCode: string }>();
  const roomCode = params?.roomCode ?? "";
  const title = roomName || "Poker room";

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      toast.success("Copied to clipboard");
    } catch (error) {
      toast.error("Failed to copy");
      console.error("Failed to copy: ", error);
    }
  };

  const shareRoom = async () => {
    try {
      const result = await shareLink(window.location.href, roomName);
      if (result === "copied") toast.success("Share link copied");
    } catch (error) {
      toast.error("Could not share or copy the link");
      console.error("Failed to share: ", error);
    }
  };

  return (
    <header className="poker-room-panel flex w-full min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-4 shadow-sm sm:px-5">
      <div className="min-w-0 flex-1 sm:basis-48">
        <nav
          aria-label="Breadcrumb"
          className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-border bg-background/70 px-2.5 py-1 text-xs text-muted-foreground"
        >
          <Link
            href="/room"
            className="inline-flex shrink-0 items-center gap-1 rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Rooms
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="truncate">
            {title}
          </span>
        </nav>
        <h1 className="mt-2 min-w-0 wrap-anywhere text-xl leading-tight font-bold tracking-tight text-card-foreground sm:text-2xl">
          {title}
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

      <div className="hidden max-w-full flex-wrap items-center justify-end gap-2 sm:flex">
        <CopyBtn variant="outline" text={roomCode} disableTooltip>
          <Copy aria-hidden="true" />
          <span>Copy Room Code</span>
        </CopyBtn>
        <ShareBtn size="default" variant="outline">
          Share
        </ShareBtn>
        <Button
          variant="outline"
          className="cursor-pointer"
          render={<Link href="/room" />}
          nativeButton={false}
        >
          Leave Room
        </Button>
      </div>

      <div className="sm:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="outline" size="icon" aria-label="Room actions">
                <Menu />
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={copyRoomCode}>
              Copy Room Code
            </DropdownMenuItem>
            <DropdownMenuItem onClick={shareRoom}>Share</DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/room">Leave Room</Link>} />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

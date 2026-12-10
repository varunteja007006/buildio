"use client";

import { CopyBtn } from "@workspace/game-ui/components/atoms/copy-btn";
import { ShareBtn } from "@workspace/game-ui/components/atoms/share-btn";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Badge } from "@workspace/ui/components/badge";
import { useQuery } from "convex/react";
import { Copy } from "lucide-react";
import { useParams } from "next/navigation";
import { type ReactNode, useRef } from "react";

import { Greenery } from "@/components/atoms/festive-art";
import { RoomNavigation } from "@/components/room-navigation";
import {
  SnowflakeIcon,
  type SnowflakeIconHandle,
} from "@/components/snowflake-icon";

export function RoomHeader({ children }: { children?: ReactNode }) {
  const params = useParams();
  const roomCode = params?.roomCode ?? "";
  const { userToken } = useUserStore();
  const snowflakeRef = useRef<SnowflakeIconHandle>(null);

  const gameState = useQuery(
    api.secretSanta.getGameState,
    userToken ? { roomCode: roomCode as string, userToken } : "skip",
  );

  return (
    <div className="relative isolate grid w-full items-start gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-5">
      <RoomNavigation roomCode={roomCode as string} />
      <Greenery className="pointer-events-none absolute -right-8 -top-7 -z-10 w-40 rotate-12 opacity-20" />
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <div
          className="flex min-w-0 items-start gap-2 font-[family-name:var(--santa-display)] text-2xl font-bold tracking-tight text-primary sm:text-3xl"
          onMouseEnter={() => snowflakeRef.current?.startAnimation()}
          onMouseLeave={() => snowflakeRef.current?.stopAnimation()}
        >
          <SnowflakeIcon
            ref={snowflakeRef}
            size={16}
            className="mt-2 shrink-0 text-primary sm:mt-2.5"
          />
          <span className="min-w-0 wrap-anywhere">
            {gameState?.room?.room_name}
          </span>
        </div>
        {gameState?.status === "drawn" && (
          <Badge
            variant="secondary"
            className="p-1.5 text-secondary-foreground"
          >
            🎉 Draw complete
          </Badge>
        )}
      </div>
      <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <CopyBtn
            text={roomCode as string}
            size="sm"
            variant="outline"
            className="h-9 cursor-pointer rounded-full"
            tooltipText="Copy room code to share"
          >
            <Copy />
            Copy code
          </CopyBtn>
          <ShareBtn
            size="icon"
            variant="outline"
            aria-label="Share room link"
          />
        </div>
        {children}
      </div>
    </div>
  );
}

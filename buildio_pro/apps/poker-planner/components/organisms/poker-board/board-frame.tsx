import type { ReactNode } from "react";

import { PokerBoardHeader } from "./poker-board-header";
import styles from "./voting-panel.module.css";

export function BoardFrame({
  roomName,
  isHost,
  children,
  participants,
}: Readonly<{
  roomName?: string;
  isHost?: boolean;
  children?: ReactNode;
  participants?: ReactNode;
}>) {
  return (
    <div className="flex w-full flex-col gap-4 px-4 py-2">
      <PokerBoardHeader isHost={isHost} roomName={roomName} />
      <div className="flex min-w-0 flex-col items-start gap-6 xl:flex-row">
        <div className="w-full min-w-0 flex-1">
          {children ?? (
            <div className={styles.panel}>
              <div className={styles.controls} aria-hidden="true">
                <div className="h-[47px] w-full rounded-lg bg-muted" />
                <div className="h-4" />
              </div>
              <div className={styles.stage}>
                <p role="status" className="text-center text-muted-foreground">
                  Loading your profile…
                </p>
              </div>
            </div>
          )}
        </div>
        <div className="min-h-48 w-full shrink-0 xl:w-80 2xl:w-96">
          {participants ?? (
            <div
              aria-hidden="true"
              className="poker-room-panel h-48 rounded-xl border p-4"
            >
              <div className="h-5 w-36 rounded bg-muted" />
              <div className="mt-6 h-10 rounded bg-muted" />
              <div className="mt-4 h-10 rounded bg-muted" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

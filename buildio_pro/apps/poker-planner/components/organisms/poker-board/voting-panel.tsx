import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import type { ReactNode } from "react";

import { PokerCards } from "./poker-card";
import { PokerResults } from "./poker-results";
import styles from "./voting-panel.module.css";

export function VotingPanel({
  storyId,
  active,
  loading,
  controls,
}: Readonly<{
  storyId: Id<"poker_stories"> | null;
  active: boolean;
  loading: boolean;
  controls: ReactNode;
}>) {
  return (
    <div className={styles.panel}>
      {controls}
      <div className={styles.stage}>
        {active || loading ? (
          <PokerCards key={storyId ?? "idle"} storyId={storyId} />
        ) : (
          <PokerResults
            storyId={null}
            fallback={<PokerCards storyId={null} />}
          />
        )}
      </div>
    </div>
  );
}

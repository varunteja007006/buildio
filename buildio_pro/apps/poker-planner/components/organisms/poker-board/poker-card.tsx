import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { cn } from "@workspace/ui/lib/utils";
import { useMutation } from "convex/react";
import React from "react";
import { toast } from "sonner";

import { CardFace } from "./card-face";
import styles from "./poker-card.module.css";

const POKER_CARDS = [1, 2, 3, 5, 8, 13, 21, 0];

export function PokerCards({
  storyId,
  // unlockAudio,
  // playBeep,
}: Readonly<{
  storyId: Id<"poker_stories"> | null;
  // unlockAudio: () => void;
  // playBeep: () => void;
}>) {
  const [selectedCard, setSelectedCard] = React.useState<number | null>(null);
  const [isVoting, setIsVoting] = React.useState(false);

  const { userToken } = useUserStore();
  const captureStoryPoint = useMutation(api.storyPoints.captureStoryPoint);

  const onCardClick = async (value: number) => {
    if (!userToken || !storyId || isVoting || selectedCard === value) return;

    // unlockAudio();
    setIsVoting(true);
    try {
      const result = await captureStoryPoint({
        storyId,
        storypoint: value,
        token: userToken,
      });
      if (result.success) {
        setSelectedCard(value);
        // playBeep();
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error("Could not save your vote. Please try again.");
    } finally {
      setIsVoting(false);
    }
  };

  return (
    <section className={styles.deckArea} aria-label="Your estimate">
      <h2 className={styles.heading} aria-live="polite">
        {selectedCard === null
          ? "Your estimate"
          : selectedCard === 0
            ? "Break selected"
            : `Your estimate is ${selectedCard}`}
      </h2>
      <p className={styles.instruction}>
        {isVoting
          ? "Saving your vote…"
          : selectedCard !== null
            ? "Vote saved. Pick again to change it."
            : storyId
              ? "Select a card to vote privately"
              : "Start an estimation round to vote"}
      </p>
      <div className={styles.table}>
        <div className={styles.deck}>
          {POKER_CARDS.map((value, index) => (
            <button
              key={value}
              aria-label={
                value === 0
                  ? "Take a break"
                  : `Vote ${value} ${value === 1 ? "point" : "points"}`
              }
              className={cn(
                styles.face,
                styles.card,
                value === 0 && styles.break,
                selectedCard === value && styles.selected,
              )}
              aria-pressed={selectedCard === value}
              style={
                {
                  "--angle": `${[-10, -7, -4, -1, 2, 5, 8, 11][index]}deg`,
                  "--arc": `${[26, 14, 5, 0, 2, 8, 16, 28][index]}px`,
                } as React.CSSProperties
              }
              onClick={() => onCardClick(value)}
              disabled={!userToken || !storyId || isVoting}
            >
              <CardFace value={value} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

import usePresence from "@convex-dev/presence/react";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { cn } from "@workspace/ui/lib/utils";
import { useQuery } from "convex/react";
import { Check, Crown } from "lucide-react";
import { useParams } from "next/navigation";
import React from "react";

// import { completedByNewVote } from "./all-voted-transition";
import { FireworksNotifier } from "./fireworks";
import { ReactionsMenu } from "./participant-card";
import { ParticipantRow } from "./participant-row";
import styles from "./poker-heading.module.css";
import { ConfettiSideCanonsNotifier } from "./reaction-collection";

export function Participants({
  storyId,
  ownerId,
  // onAllVoted,
}: Readonly<{
  storyId: Id<"poker_stories"> | null;
  ownerId?: string;
  // onAllVoted: () => void;
}>) {
  const params = useParams();
  const roomCode = params?.roomCode ?? "unknown-room";
  const { user, userToken } = useUserStore();
  const userId = user?.success === true ? user.id : undefined;
  const presenceState = usePresence(
    api.presence,
    `poker:${roomCode}`,
    userToken,
  );
  const roomStoryPoints = useQuery(
    api.storyPoints.getStoryPoints,
    storyId && userToken ? { storyId, token: userToken } : "skip",
  );
  const voters = React.useMemo(
    () =>
      new Set<string>(roomStoryPoints?.storyPoints?.map((vote) => vote.userId)),
    [roomStoryPoints],
  );

  /* All-voted sound temporarily disabled.
  const voteSnapshot = React.useRef<{
    storyId: string;
    complete: boolean;
    voters: Set<string>;
  } | null>(null);
  const soundedStories = React.useRef(new Set<string>());
  React.useEffect(() => {
    if (!storyId) {
      voteSnapshot.current = null;
      return;
    }
    if (!presenceState || !roomStoryPoints?.success) {
      voteSnapshot.current = null;
      return;
    }

    const onlineVoters = presenceState.filter(
      (participant) => participant.online,
    );
    const complete =
      onlineVoters.length > 0 &&
      onlineVoters.every(({ userId: id }) => voters.has(id));
    const current = { storyId, complete, voters };
    const previous = voteSnapshot.current;
    if (
      previous?.storyId === storyId &&
      !soundedStories.current.has(storyId) &&
      completedByNewVote(previous, current)
    ) {
      soundedStories.current.add(storyId);
      onAllVoted();
    }
    voteSnapshot.current = current;
  }, [onAllVoted, presenceState, roomStoryPoints, storyId, voters]);
  */

  type Participant = NonNullable<typeof presenceState>[number] & {
    emoji?: string;
    role?: string;
    hasVoted: boolean;
  };
  const participantList = React.useMemo<Participant[]>(
    () =>
      presenceState
        ?.map((participant) => ({
          ...participant,
          hasVoted: voters.has(participant.userId),
        }))
        .sort(
          (a, b) => Number(b.userId === userId) - Number(a.userId === userId),
        ) ?? [],
    [presenceState, userId, voters],
  );

  return (
    <section
      aria-labelledby="team-members-heading"
      className="poker-room-panel overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <header
        className={cn(
          styles.participants,
          "flex items-center justify-between gap-2 border-b px-4 py-2.5",
        )}
      >
        <h2
          id="team-members-heading"
          className="min-w-0 text-lg font-medium tracking-tight"
        >
          Around the table
        </h2>
        <span
          className={cn(
            styles.count,
            "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums",
          )}
        >
          {participantList.length}
          <span className="sr-only"> members</span>
        </span>
      </header>

      {participantList.length ? (
        <ul className="divide-y divide-[var(--poker-room-border)] px-3">
          {participantList.map((participant) => (
            <ParticipantRow
              key={participant.userId}
              participant={participant}
              isOwner={participant.userId === ownerId}
              isYou={participant.userId === userId}
              isVoting={!!storyId}
              actions={
                participant.userId === userId ? <ReactionsMenu /> : undefined
              }
            />
          ))}
        </ul>
      ) : (
        <p
          className="px-4 py-6 text-center text-sm text-muted-foreground"
          role="status"
        >
          {presenceState
            ? "Waiting for teammates to join."
            : "Loading team members…"}
        </p>
      )}

      <footer className="flex items-center justify-center gap-3 border-t border-border px-2 py-1.5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Crown
            aria-hidden="true"
            className="size-3 shrink-0 fill-amber-500 text-amber-500"
          />
          Host
        </span>
        <span className="inline-flex items-center gap-1">
          <Check aria-hidden="true" className="size-3 shrink-0" />
          Voted
        </span>
      </footer>
      {presenceState && <ConfettiSideCanonsNotifier />}
      {presenceState && <FireworksNotifier />}
    </section>
  );
}

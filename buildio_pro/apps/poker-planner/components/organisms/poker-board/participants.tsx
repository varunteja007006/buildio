import usePresence from "@convex-dev/presence/react";
import { getEmojiForUserId } from "@workspace/game-ui/lib/emoji";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { getTimeAgo } from "@workspace/game-ui/lib/time-ago";
import { ROLE_LABELS, type Role } from "@workspace/game-ui/lib/validators";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { Badge } from "@workspace/ui/components/badge";
import { useQuery } from "convex/react";
import { Crown, Users } from "lucide-react";
import { useParams } from "next/navigation";
import React from "react";

// import { completedByNewVote } from "./all-voted-transition";
import { FireworksNotifier } from "./fireworks";
import { ReactionsMenu } from "./participant-card";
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

  const onlineStatus = storyId ? "Thinking" : "Online";

  return (
    <section
      aria-labelledby="team-members-heading"
      className="poker-room-panel overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <header className="flex items-center justify-between gap-2 border-b border-border bg-secondary/30 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <Users aria-hidden="true" className="size-4 shrink-0 text-primary" />
          <div className="min-w-0">
            <h2
              id="team-members-heading"
              className="truncate text-sm font-semibold"
            >
              Team Members
            </h2>
            <p className="text-xs text-muted-foreground">Around the table</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-border bg-background/70 px-2 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
          {participantList.length}
          <span className="sr-only"> members</span>
        </span>
      </header>

      {participantList.length ? (
        <ul className="divide-y divide-border px-3">
          {participantList.map((participant) => {
            const isOwner = participant.userId === ownerId;
            const offlineStatus = participant.lastDisconnected
              ? getTimeAgo(participant.lastDisconnected)
              : "Offline";

            return (
              <li
                key={participant.userId}
                className="flex min-w-0 items-center gap-3 py-2.5"
              >
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-background text-lg"
                >
                  {participant.emoji ?? getEmojiForUserId(participant.userId)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-1">
                    <span className="truncate text-sm font-medium">
                      {participant.name ?? "Unknown User"}
                    </span>
                    {isOwner && (
                      <>
                        <Crown
                          aria-hidden="true"
                          className="size-3 shrink-0 fill-amber-500 text-amber-500"
                        />
                        <span className="sr-only">Host</span>
                      </>
                    )}
                    {participant.role && (
                      <Badge variant="secondary" className="px-1.5 text-[10px]">
                        {ROLE_LABELS[participant.role as Role]}
                      </Badge>
                    )}
                    {participant.userId === userId && (
                      <span className="sr-only">(you)</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {participant.hasVoted ? (
                      <>
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                          Voted <span aria-hidden="true">👍</span>
                        </span>
                        {!participant.online && ` · ${offlineStatus}`}
                      </>
                    ) : participant.online ? (
                      <>
                        {onlineStatus}
                        {storyId && <span aria-hidden="true"> ⏳</span>}
                      </>
                    ) : (
                      offlineStatus
                    )}
                  </p>
                </div>
                {participant.userId === userId && <ReactionsMenu />}
              </li>
            );
          })}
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

      <footer className="flex items-center justify-center gap-4 border-t border-border px-3 py-2 text-xs text-muted-foreground">
        <span>
          <span aria-hidden="true">👑</span> Host
        </span>
        <span>
          <span aria-hidden="true">👍</span> Voted
        </span>
      </footer>
      {presenceState && <ConfettiSideCanonsNotifier />}
      {presenceState && <FireworksNotifier />}
    </section>
  );
}

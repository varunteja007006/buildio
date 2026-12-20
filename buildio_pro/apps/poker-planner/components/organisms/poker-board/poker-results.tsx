import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";

import { PokerResultChart } from "./poker-chart-result";

export function PokerResults({
  storyId,
  fallback,
}: Readonly<{
  storyId: Id<"poker_stories"> | null;
  fallback?: ReactNode;
}>) {
  const { userToken } = useUserStore();
  const params = useParams();
  const roomCode = params?.roomCode as string;

  const result = useQuery(
    api.storyPoints.getStoryPointsStats,
    storyId && userToken
      ? { token: userToken, storyId }
      : { token: userToken, roomCode },
  );

  if (!result?.success) {
    return fallback ?? null;
  }

  const chartData = result.chartData ?? [];
  if (!chartData.length) {
    return (
      <p role="status" className="text-center text-sm text-muted-foreground">
        No votes were cast this round.
      </p>
    );
  }

  const total = chartData.reduce((sum, item) => sum + item.value, 0);
  const estimates = chartData.filter(({ name }) => name !== "0").length;
  const votes = total === 1 ? "1 vote" : `${total} votes`;
  let summary = votes;
  if (total > 1 && chartData.length === 1 && estimates === 1) {
    summary = `Unanimous agreement · ${votes}`;
  } else if (estimates > 1) {
    summary = `${votes} · ${estimates} distinct estimates`;
  }

  return (
    <section
      aria-label="Vote results"
      className="mx-auto h-full w-full min-w-0 max-w-4xl overflow-y-auto p-2 [scrollbar-gutter:stable]"
    >
      <div className="@container/results mx-auto w-full">
        <div className="mx-auto flex w-full min-w-0 max-w-xl flex-col">
          <PokerResultChart chartData={chartData} />
          <p className="pt-1 text-center text-xs text-muted-foreground">
            {summary}
          </p>
        </div>
      </div>
    </section>
  );
}

import { cn } from "@workspace/ui/lib/utils";
import { Star } from "lucide-react";

import { CardFace } from "./card-face";
import card from "./poker-card.module.css";
import styles from "./poker-chart-result.module.css";
import { formatVoteLabel } from "./vote-label";

export function PokerResultChart({
  chartData,
}: Readonly<{
  chartData: { name: string; value: number }[];
}>) {
  const maxVotes = Math.max(...chartData.map(({ value }) => value));
  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className={styles.chart}>
      <ul className={styles.columns} aria-label="Estimation results">
        {chartData.map(({ name, value }) => {
          const leader = value === maxVotes;
          const points = Number(name);
          return (
            <li key={name} className={styles.column}>
              <div className={styles.plot}>
                <span className={styles.count}>
                  {value} {value === 1 ? "vote" : "votes"}
                </span>
                <div
                  aria-hidden="true"
                  className={styles.stack}
                  style={{
                    width: `calc(var(--size) * ${0.5 + (0.5 * value) / maxVotes})`,
                  }}
                >
                  {value >= 3 && (
                    <span className={cn(card.face, styles.back)} />
                  )}
                  {value >= 2 && (
                    <span className={cn(card.face, styles.middle)} />
                  )}
                  <span className={cn(card.face, points === 0 && card.break)}>
                    <CardFace value={points} />
                    {leader && points !== 0 && (
                      <span className={styles.glints}>✦</span>
                    )}
                  </span>
                </div>
              </div>
              <div className={styles.caption}>
                <span className="font-medium">
                  {formatVoteLabel(name)}
                  {points === 0 ? "" : points === 1 ? " point" : " points"}
                </span>
                {leader && (
                  <span className={styles.badge}>
                    Most voted{" "}
                    <Star aria-hidden="true" className="size-3 fill-current" />
                  </span>
                )}
                <span className="text-xs text-muted-foreground">
                  {Math.round((100 * value) / total)}% of votes
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

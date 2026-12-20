import { getEmojiForUserId } from "@workspace/game-ui/lib/emoji";
import { getTimeAgo } from "@workspace/game-ui/lib/time-ago";
import { ROLE_LABELS, type Role } from "@workspace/game-ui/lib/validators";
import { cn } from "@workspace/ui/lib/utils";
import { Check, Crown } from "lucide-react";
import type { ReactNode } from "react";

import styles from "./participant-row.module.css";

type ParticipantRowProps = Readonly<{
  participant: {
    userId: string;
    name?: string;
    emoji?: string;
    role?: string;
    online?: boolean;
    lastDisconnected?: number;
    hasVoted: boolean;
  };
  isOwner: boolean;
  isYou: boolean;
  isVoting: boolean;
  actions?: ReactNode;
}>;

export function ParticipantRow({
  participant,
  isOwner,
  isYou,
  isVoting,
  actions,
}: ParticipantRowProps) {
  const { online, hasVoted, name, userId, emoji, role, lastDisconnected } =
    participant;
  const status = hasVoted
    ? "Voted"
    : online === false
      ? "Offline"
      : online === undefined
        ? "Joined"
        : isVoting
          ? "Thinking…"
          : null;

  return (
    <li className="flex min-w-0 items-center gap-2 py-2 sm:gap-3 sm:py-2.5">
      <span className="relative grid shrink-0 place-items-center">
        <span
          role="img"
          aria-label={`${name ?? "Unknown user"}: ${online ? "Online" : online === false ? "Offline" : "Joined"}`}
          className={cn(
            styles.avatar,
            online === true && styles.online,
            online === false && "opacity-60",
          )}
        >
          {emoji ?? getEmojiForUserId(userId)}
        </span>
        {isOwner && (
          <span
            role="img"
            aria-label="Host"
            className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-amber-400 text-amber-950 shadow-sm ring-2 ring-background"
          >
            <Crown aria-hidden="true" className="size-2.5 fill-current" />
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium" title={name}>
          {name ?? "Unknown User"}
        </span>
        {(isYou || role) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
            {isYou && <span className="text-[10px]">You</span>}
            {role && <span>{ROLE_LABELS[role as Role] ?? role}</span>}
          </div>
        )}
        {online === false && !!lastDisconnected && (
          <p className="mt-0.5 text-xs leading-tight text-muted-foreground">
            {getTimeAgo(lastDisconnected)}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1 empty:hidden">
        {(hasVoted || (isVoting && online === true)) && (
          <span className={cn(styles.status, hasVoted && styles.voted)}>
            {hasVoted && <Check aria-hidden="true" className="size-3.5" />}
            {status}
          </span>
        )}
        {actions}
      </div>
    </li>
  );
}

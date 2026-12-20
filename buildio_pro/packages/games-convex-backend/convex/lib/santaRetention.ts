import type { Doc } from "../_generated/dataModel";

const DAY_MS = 24 * 60 * 60 * 1000;
export const SANTA_RETENTION_MS = 45 * DAY_MS;

export function parseExchangeDate(value: string | undefined): number | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
    ? date.getTime()
    : null;
}

type Room = Pick<
  Doc<"santa_rooms">,
  "exchangeDate" | "lastExchangeActivityAt" | "created_at"
>;
type Game = Pick<
  Doc<"santa_room_games">,
  "created_at" | "drawn_at" | "drawSchedule" | "drawScheduleFailure"
>;

export function exchangeRetainedSince(room: Room, game: Game | null): number {
  const exchangeDate = parseExchangeDate(room.exchangeDate);
  return Math.max(
    exchangeDate === null ? 0 : exchangeDate + DAY_MS,
    room.created_at,
    room.lastExchangeActivityAt ?? 0,
    game?.created_at ?? 0,
    game?.drawn_at ?? 0,
    game?.drawSchedule?.scheduledAt ?? 0,
    game?.drawScheduleFailure?.attemptedAt ?? 0,
  );
}

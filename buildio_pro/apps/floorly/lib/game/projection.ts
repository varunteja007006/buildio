import { canStand } from "../office-map.ts";
import type { Position } from "../types";
import type { Direction } from "./types";

export function project({ x, y }: Position, z = 0) {
  return { x: x - y, y: (x + y) / 2 - z };
}
export function unproject({ x, y }: Position) {
  return { x: y + x / 2, y: y - x / 2 };
}

export function walk(
  from: Position,
  keys: ReadonlySet<Direction>,
  seconds: number,
) {
  const vector = unproject({
    x: Number(keys.has("right")) - Number(keys.has("left")),
    y: Number(keys.has("down")) - Number(keys.has("up")),
  });
  const length = Math.hypot(vector.x, vector.y);
  if (!length) return from;
  const scale = (190 * Math.min(seconds, 0.05)) / length;
  const next = { ...from };
  const x = from.x + vector.x * scale;
  if (canStand({ ...next, x })) next.x = x;
  const y = from.y + vector.y * scale;
  if (canStand({ ...next, y })) next.y = y;
  return next;
}

import type { OfficeZone, Position } from "./types";

export const FLOOR_WIDTH = 1120;
export const FLOOR_HEIGHT = 720;
export const SPAWN: Position = { x: 560, y: 610 };
export const VOICE_RADIUS = 240;
export const AVATAR_COLORS = {
  mint: "#54bda0",
  violet: "#a28bd4",
  peach: "#df9879",
  sky: "#78a9d0",
} as const;
export type Obstacle = Position & {
  width: number;
  height: number;
  kind: "desk" | "plant" | "table" | "sofa";
};
export const OBSTACLES: Obstacle[] = [
  { x: 100, y: 180, width: 150, height: 66, kind: "desk" },
  { x: 300, y: 180, width: 150, height: 66, kind: "desk" },
  { x: 100, y: 360, width: 150, height: 66, kind: "desk" },
  { x: 300, y: 360, width: 150, height: 66, kind: "desk" },
  { x: 770, y: 130, width: 200, height: 90, kind: "table" },
  { x: 770, y: 440, width: 180, height: 64, kind: "sofa" },
  { x: 65, y: 65, width: 32, height: 32, kind: "plant" },
  { x: 1010, y: 620, width: 32, height: 32, kind: "plant" },
];
export function getZone({ x, y }: Position): OfficeZone {
  if (x >= 690 && y < 320) return "huddle";
  if (x >= 690 && y >= 370) return "lounge";
  return "floor";
}
export function canStand({ x, y }: Position) {
  return (
    x >= 24 &&
    x <= FLOOR_WIDTH - 24 &&
    y >= 24 &&
    y <= FLOOR_HEIGHT - 24 &&
    !OBSTACLES.some(
      (o) =>
        x > o.x - 18 &&
        x < o.x + o.width + 18 &&
        y > o.y - 18 &&
        y < o.y + o.height + 18,
    )
  );
}

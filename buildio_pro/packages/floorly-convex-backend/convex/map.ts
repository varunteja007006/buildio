export const WIDTH = 1120;
export const HEIGHT = 720;
export const SPAWN = { x: 560, y: 610 };
export const SESSION_TTL = 45_000;
export const MAX_MEMBERS = 24;
export const MAX_SESSIONS = 48;
export const OBSTACLES = [
  { x: 100, y: 180, width: 150, height: 66 },
  { x: 300, y: 180, width: 150, height: 66 },
  { x: 100, y: 360, width: 150, height: 66 },
  { x: 300, y: 360, width: 150, height: 66 },
  { x: 770, y: 130, width: 200, height: 90 },
  { x: 770, y: 440, width: 180, height: 64 },
  { x: 65, y: 65, width: 32, height: 32 },
  { x: 1010, y: 620, width: 32, height: 32 },
];
export function canStand({ x, y }: { x: number; y: number }) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x >= 24 &&
    x <= WIDTH - 24 &&
    y >= 24 &&
    y <= HEIGHT - 24 &&
    !OBSTACLES.some(
      (o) =>
        x > o.x - 18 &&
        x < o.x + o.width + 18 &&
        y > o.y - 18 &&
        y < o.y + o.height + 18,
    )
  );
}
export function getZone({ x, y }: { x: number; y: number }) {
  if (x >= 690 && y < 320) return "huddle" as const;
  if (x >= 690 && y >= 370) return "lounge" as const;
  return "floor" as const;
}
export function validMove(
  from: { x: number; y: number },
  to: { x: number; y: number },
  elapsed: number,
) {
  if (!canStand(to)) return false;
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const allowance = Math.min(Math.max(elapsed, 0), 2_000) * 0.3 + 32;
  if (distance > allowance) return false;
  if (clearSegment(from, to)) return true;
  // Batched samples can include a valid turn around a furniture corner.
  if (Math.abs(to.x - from.x) + Math.abs(to.y - from.y) > allowance)
    return false;
  const corners = [
    { x: to.x, y: from.y },
    { x: from.x, y: to.y },
  ];
  return corners.some(
    (corner) =>
      canStand(corner) &&
      clearSegment(from, corner) &&
      clearSegment(corner, to),
  );
}

function clearSegment(
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.ceil(distance / 8);
  for (let i = 1; i < steps; i++) {
    if (
      !canStand({
        x: from.x + ((to.x - from.x) * i) / steps,
        y: from.y + ((to.y - from.y) * i) / steps,
      })
    )
      return false;
  }
  return true;
}

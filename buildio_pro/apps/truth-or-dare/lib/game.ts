export function spinRotation(rotation: number, random = Math.random()) {
  const target = random * 360;
  return rotation + 5 * 360 + ((target - (rotation % 360) + 360) % 360);
}

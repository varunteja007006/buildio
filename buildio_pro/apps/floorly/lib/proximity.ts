import { VOICE_RADIUS } from "./office-map.ts";
import type { Colleague } from "./types.ts";

export function listeningVolume(self: Colleague, other?: Colleague): number {
  if (!other || other.id === self.id || other.zone !== self.zone) return 0;
  const distance = Math.hypot(other.x - self.x, other.y - self.y);
  return Math.max(0, 1 - distance / VOICE_RADIUS);
}

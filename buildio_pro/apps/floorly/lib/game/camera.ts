import type Phaser from "phaser";

import { FLOOR_HEIGHT, FLOOR_WIDTH } from "../office-map";
import type { Position } from "../types";
import { project } from "./projection";

const middle = project({ x: FLOOR_WIDTH / 2, y: FLOOR_HEIGHT / 2 });
// Keep the room centered until the avatar approaches a viewport edge.
export function frameOffice(
  camera: Phaser.Cameras.Scene2D.Camera,
  local: Position,
) {
  const foot = project(local);
  const { width, height } = camera;
  const zoom = Math.max(1, Math.min(1.35, width / 1050, height / 750));
  const w = width / zoom,
    h = height / zoom;
  const marginX = Math.min(95, w / 2);
  const top = Math.min(125, h / 2);
  const bottom = Math.min(150, h / 2);
  camera
    .setZoom(zoom)
    .centerOn(
      Math.max(
        foot.x - w / 2 + marginX,
        Math.min(middle.x, foot.x + w / 2 - marginX),
      ),
      Math.max(
        foot.y - h / 2 + bottom,
        Math.min(middle.y - 35, foot.y + h / 2 - top),
      ),
    );
}

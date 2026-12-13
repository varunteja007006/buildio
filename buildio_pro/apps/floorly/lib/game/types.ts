import type { Colleague, Position } from "../types";

export type Direction = "up" | "down" | "left" | "right";

export type OfficeGameBridge = {
  directions: Set<Direction>;
  read: () => {
    self: Colleague;
    colleagues: Colleague[];
    disabled: boolean;
  };
  onMove: (position: Position) => void;
  onReady: () => void;
};

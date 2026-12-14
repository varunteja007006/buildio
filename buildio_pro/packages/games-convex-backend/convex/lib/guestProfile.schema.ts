import { v } from "convex/values";

import type { RoomApp } from "./roomApp";
import { SANTA_USER_NAME_LIMIT } from "./santaLimits";

export const displayNameLimits = {
  poker: 40,
  scribble: 100,
  santa: SANTA_USER_NAME_LIMIT,
} satisfies Record<RoomApp, number>;

export const guestEmoji = v.union(
  v.literal("😊"),
  v.literal("😃"),
  v.literal("😎"),
  v.literal("🤓"),
  v.literal("😇"),
  v.literal("🤖"),
  v.literal("👻"),
  v.literal("🐶"),
  v.literal("🐱"),
  v.literal("🐰"),
  v.literal("🥳"),
  v.literal("🤩"),
  v.literal("🥰"),
  v.literal("😈"),
  v.literal("🥸"),
  v.literal("🤠"),
  v.literal("👽"),
  v.literal("💩"),
  v.literal("🐸"),
  v.literal("🦊"),
  v.literal("🐼"),
  v.literal("🐵"),
  v.literal("🦄"),
  v.literal("🐻"),
  v.literal("🐯"),
  v.literal("🦁"),
  v.literal("🐨"),
  v.literal("🐷"),
  v.literal("🐙"),
  v.literal("🦋"),
);

export const guestProfileFields = {
  emoji: v.optional(guestEmoji),
  role: v.optional(
    v.union(
      v.literal("frontend"),
      v.literal("backend"),
      v.literal("mobile"),
      v.literal("qa"),
      v.literal("ba"),
    ),
  ),
};

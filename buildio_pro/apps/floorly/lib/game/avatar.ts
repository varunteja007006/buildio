import type Phaser from "phaser";

import { AVATAR_COLORS } from "../office-map";
import type { Colleague } from "../types";
import { project } from "./projection";
export type AvatarView = {
  container: Phaser.GameObjects.Container;
  label: Phaser.GameObjects.Text;
  appearance: string;
};

export function createAvatar(
  scene: Phaser.Scene,
  person: Colleague,
): AvatarView {
  const color = Number.parseInt(AVATAR_COLORS[person.color].slice(1), 16);
  const g = scene.add.graphics();
  g.fillStyle(0x27304c, 0.2).fillEllipse(0, 0, 42, 17);
  if (person.isSelf) g.lineStyle(3, 0x6847ef).strokeEllipse(0, 0, 53, 26);
  for (const x of [-8, 8]) {
    g.fillStyle(0x33364a).fillRoundedRect(x - 5, -18, 10, 19, 4);
    g.fillStyle(0xffffff).fillRoundedRect(x - 6, -5, 12, 6, 3);
  }
  g.fillStyle(color).fillRoundedRect(-17, -36, 34, 25, 9);
  g.lineStyle(2, 0xffffff, 0.65).strokeRoundedRect(-17, -36, 34, 25, 9);
  const skin = person.color === "peach" ? 0xaf6849 : 0xffc798;
  const hair = person.color === "sky" ? 0x925137 : 0x363044;
  g.fillStyle(hair).fillCircle(0, -46, 17);
  g.fillStyle(skin).fillCircle(0, -43, 14);
  g.fillStyle(hair).fillEllipse(-5, -54, 24, 13).fillEllipse(10, -52, 11, 16);
  for (const x of [-5, 5]) g.fillStyle(0x33283b).fillCircle(x, -43, 1.8);
  g.lineStyle(1.5, 0x873f43).lineBetween(-2, -37, 2, -37);
  const foot = project(person);
  const container = scene.add.container(foot.x, foot.y, [g]);
  const label = scene.add
    .text(foot.x, foot.y - 76, person.isSelf ? "You" : person.name, {
      fontFamily: "Arial, sans-serif",
      fontSize: "14px",
      fontStyle: "bold",
      color: "#fff",
      backgroundColor: person.isSelf ? "#5b40ce" : "#27263e",
      padding: { x: 10, y: 5 },
    })
    .setOrigin(0.5)
    .setResolution(2)
    .setDepth(person.isSelf ? 2001 : 2000);
  return { container, label, appearance: `${person.color}:${person.isSelf}` };
}

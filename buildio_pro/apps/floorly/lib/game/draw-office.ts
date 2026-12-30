import Phaser from "phaser";

import { FLOOR_WIDTH, FLOOR_HEIGHT, OBSTACLES } from "../office-map";
import { project } from "./projection";

type Graphics = Phaser.GameObjects.Graphics;

// Phaser 4 requires Vector2 instances for point-based drawing calls.
function toVector2(point: { x: number; y: number }) {
  return new Phaser.Math.Vector2(point.x, point.y);
}
function block(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
  rise: number,
  color: number,
) {
  const corners = (level: number) =>
    [
      project({ x, y }, level),
      project({ x: x + w, y }, level),
      project({ x: x + w, y: y + h }, level),
      project({ x, y: y + h }, level),
    ] as const;
  const top = corners(z + rise);
  if (rise) {
    const base = corners(z);
    for (const i of [1, 2] as const) {
      const j = i === 1 ? 2 : 3;
      const side = [base[i], base[j], top[j], top[i]];
      g.fillStyle(color)
        .fillPoints(side.map(toVector2), true)
        .fillStyle(0x332444, i === 1 ? 0.25 : 0.13)
        .fillPoints(side.map(toVector2), true);
    }
  }
  g.fillStyle(color).fillPoints(top.map(toVector2), true);
}

function plant(g: Graphics, x: number, y: number, z: number) {
  block(g, x - 10, y - 10, 20, 20, z, 22, 0xfff3df);
  const p = project({ x, y }, z + 24);
  for (const [dx, dy, c] of [
    [-12, 0, 0x348675],
    [10, -3, 0x408d64],
    [0, -19, 0x5ca678],
    [-6, -7, 0x80bd7c],
    [6, 3, 0x58aa81],
  ] as const) {
    g.fillStyle(c).fillEllipse(p.x + dx, p.y + dy, 19, 32);
  }
}

export function drawOffice(scene: Phaser.Scene) {
  const floor = scene.add.graphics().setDepth(-1);
  block(floor, 0, 0, FLOOR_WIDTH, FLOOR_HEIGHT, -26, 26, 0xffeed6);
  for (let x = 0; x < FLOOR_WIDTH; x += 80) {
    for (let y = 0; y < FLOOR_HEIGHT; y += 40) {
      block(
        floor,
        x,
        y,
        79,
        39,
        0,
        0,
        (x / 80 + y / 40) % 2 ? 0xf1d3ae : 0xf6dbb9,
      );
    }
  }
  for (const vertical of [true, false]) {
    const length = vertical ? FLOOR_HEIGHT : FLOOR_WIDTH;
    const wall = (
      start: number,
      end: number,
      z: number,
      rise: number,
      color: number,
    ) =>
      block(
        floor,
        vertical ? -10 : start,
        vertical ? start : -10,
        vertical ? 10 : end,
        vertical ? end : 10,
        z,
        rise,
        color,
      );
    wall(0, length, 0, 109, 0xfff8eb);
    wall(0, length, 0, 9, 0xb09a95);
    wall(0, length, 109, 6, 0x608580);
    for (let i = 30; i < length - 100; i += 140) {
      wall(i, 100, 32, 62, 0x509394);
      wall(i + 4, 92, 36, 54, 0xabe3ee);
      wall(i + 48, 4, 36, 54, 0xffffff);
      wall(i, 100, 30, 5, 0xfffaf1);
    }
  }
  for (const [x, y, w, h, color] of [
    [55, 104, 445, 398, 0xabcac4],
    [690, 30, 390, 280, 0xbeb4de],
    [690, 370, 390, 304, 0xe99c84],
    [460, 548, 190, 130, 0x739f99],
  ] as const) {
    block(floor, x, y, w, h, 0, 0, color);
    block(floor, x + 9, y + 9, w - 18, h - 18, 0, 0, 0xffedd4);
    block(floor, x + 12, y + 12, w - 24, h - 24, 0, 0, color);
  }
  for (const o of OBSTACLES) {
    const { x, y, width: w, height: h, kind } = o;
    const g = scene.add.graphics().setDepth(x / 2 + y / 2 + (w + h) / 4);
    const footprint = [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ];
    for (const offset of [4, 9, 14]) {
      floor.fillStyle(0x43334e, 0.06).fillPoints(
        footprint.map((point) => toVector2(project(point, -offset))),
        true,
      );
    }
    if (kind === "plant") {
      plant(g, x + 16, y + 16, 0);
      continue;
    }
    if (kind === "sofa") {
      block(g, x, y, w, h, 0, 22, 0x357475);
      block(g, x, y, w, 14, 22, 40, 0x549e98);
      for (let i = 0; i < 3; i++)
        block(g, x + 12 + i * 52, y + 14, 51, 49, 22, 10, 0x83c6ae);
      for (const dx of [0, w - 12])
        block(g, x + dx, y, 12, h, 22, 21, 0x529994);
      block(g, x + 20, y + 15, 29, 12, 32, 22, 0xffce77);
      continue;
    }
    for (const dx of [5, w - 14])
      for (const dy of [5, h - 14])
        block(g, x + dx, y + dy, 9, 9, 0, 39, 0x465264);
    block(g, x, y, w, h, 39, 7, kind === "desk" ? 0xfff7e8 : 0xd69760);
    if (kind === "table") {
      plant(g, x + 100, y + 45, 46);
      for (const dx of [26, 143])
        block(g, x + dx, y + 34, 30, 20, 46, 3, 0xfdf4e4);
    } else {
      block(g, x + 60, y + 13, 25, 15, 46, 3, 0x495265);
      block(g, x + 70, y + 17, 6, 5, 49, 11, 0x495265);
      block(g, x + 44, y + 16, 59, 5, 59, 34, 0x38435d);
      block(g, x + 48, y + 21, 51, 1, 63, 26, 0x8199d3);
      block(g, x + 53, y + 43, 42, 12, 46, 3, 0x56617b);
      block(g, x + 115, y + 35, 13, 13, 46, 15, 0xf29a70);
      block(g, x + 13, y + 23, 22, 30, 46, 4, 0x6fb095);
    }
  }
}

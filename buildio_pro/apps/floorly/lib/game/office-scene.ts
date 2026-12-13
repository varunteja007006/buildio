import * as Phaser from "phaser";

import type { Colleague, Position } from "../types";
import { createAvatar } from "./avatar";
import type { AvatarView } from "./avatar";
import { frameOffice } from "./camera";
import { drawOffice } from "./draw-office";
import { project, walk } from "./projection";
import type { OfficeGameBridge } from "./types";

export class OfficeScene extends Phaser.Scene {
  private readonly bridge: OfficeGameBridge;
  private readonly avatars = new Map<string, AvatarView>();
  private local: Position;
  private selfId: string;
  private readonly reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  private lastSent = -200;
  private wasMoving = false;

  constructor(bridge: OfficeGameBridge) {
    super({ key: "floorly-office" });
    this.bridge = bridge;
    const { self } = bridge.read();
    this.local = { x: self.x, y: self.y };
    this.selfId = self.id;
  }

  create() {
    drawOffice(this);
    this.bridge.onReady();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.avatars.clear());
  }

  update(time: number, delta: number) {
    const { self, colleagues, disabled } = this.bridge.read();
    if (self.id !== this.selfId) {
      this.local = { x: self.x, y: self.y };
      this.selfId = self.id;
    }
    const moved = this.move(Math.min(delta, 50) / 1000, disabled);
    if ((moved && time - this.lastSent >= 200) || (!moved && this.wasMoving)) {
      this.bridge.onMove({ ...this.local });
      this.lastSent = time;
    }
    this.wasMoving = moved;
    frameOffice(this.cameras.main, this.local);
    const people = [
      ...colleagues.filter((p) => p.id !== self.id),
      { ...self, isSelf: true },
    ];
    const present = new Set(people.map((person) => person.id));
    for (const [id, avatar] of this.avatars) {
      if (!present.has(id)) {
        avatar.container.destroy();
        avatar.label.destroy();
        this.avatars.delete(id);
      }
    }
    for (const person of people) this.renderPerson(person, delta);
  }

  private move(seconds: number, disabled: boolean) {
    if (disabled) return false;
    const before = this.local;
    this.local = walk(before, this.bridge.directions, seconds);
    return before.x !== this.local.x || before.y !== this.local.y;
  }

  private renderPerson(person: Colleague, delta: number) {
    let avatar = this.avatars.get(person.id);
    const appearance = `${person.color}:${person.isSelf}`;
    if (!avatar || avatar.appearance !== appearance) {
      avatar?.container.destroy();
      avatar?.label.destroy();
      avatar = createAvatar(this, person);
      this.avatars.set(person.id, avatar);
    }
    const label = person.isSelf ? "You" : person.name;
    if (avatar.label.text !== label) avatar.label.setText(label);
    const target =
      person.id === this.selfId ? project(this.local) : project(person);
    const blend =
      person.id === this.selfId || this.reducedMotion.matches
        ? 1
        : 1 - Math.exp(-delta / 85);
    avatar.container.x += (target.x - avatar.container.x) * blend;
    avatar.container.y += (target.y - avatar.container.y) * blend;
    avatar.container.setDepth(avatar.container.y);
    avatar.label.setPosition(avatar.container.x, avatar.container.y - 76);
  }
}

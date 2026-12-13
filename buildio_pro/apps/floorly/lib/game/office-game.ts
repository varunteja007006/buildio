import * as Phaser from "phaser";

import { OfficeScene } from "./office-scene";
import type { OfficeGameBridge } from "./types";

export function createOfficeGame(
  parent: HTMLElement,
  bridge: OfficeGameBridge,
) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth,
    height: parent.clientHeight,
    backgroundColor: "#c9e6e5",
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: parent.clientWidth,
      height: parent.clientHeight,
    },
    render: { antialias: true, roundPixels: false },
    scene: [new OfficeScene(bridge)],
  });
}

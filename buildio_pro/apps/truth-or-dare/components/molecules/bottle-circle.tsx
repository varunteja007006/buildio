import { RotateCw } from "lucide-react";

import { Bottle } from "@/components/atoms/bottle";

type Props = {
  rotation: number;
  isSpinning: boolean;
  round: number;
  onSpin: () => void;
};

export function BottleCircle({ rotation, isSpinning, round, onSpin }: Props) {
  return (
    <section className="circle-panel" aria-label="Bottle spinner">
      <div className="board-topline">
        <span>
          ROUND{" "}
          {String(round + (round === 0 || isSpinning ? 1 : 0)).padStart(2, "0")}
        </span>
      </div>
      <div
        className="bottle-circle"
        aria-label="The bottle’s neck points toward the next person to take a turn"
      >
        <div className="orbit orbit-outer" />
        <div className="orbit orbit-inner" />
        <span className="board-star star-one" aria-hidden="true">
          ✦
        </span>
        <span className="board-star star-two" aria-hidden="true">
          ✧
        </span>
        <div
          className="bottle-turntable"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          <span className="direction-guide" aria-hidden="true" />
          <Bottle />
        </div>
        <span className="center-dot" aria-hidden="true" />
      </div>
      <button className="spin-button" onClick={onSpin} disabled={isSpinning}>
        <RotateCw size={19} className={isSpinning ? "spinning-icon" : ""} />
        {isSpinning
          ? "Let fate do its thing…"
          : round === 0
            ? "Spin the bottle"
            : "Spin again"}
        <span aria-hidden="true">↗</span>
      </button>
      <p className="board-caption" role="status" aria-live="polite">
        {isSpinning
          ? "Who will the bottle point to?"
          : round > 0
            ? "Whoever the neck points toward is up."
            : "Place your screen flat in the middle of your group."}
      </p>
    </section>
  );
}

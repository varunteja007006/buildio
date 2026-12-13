"use client";

import { useEffect, useRef, useState } from "react";

import { spinRotation } from "@/lib/game";

export function usePartyGame() {
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [round, setRound] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spinning = useRef(false);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function spin() {
    if (spinning.current) return;
    spinning.current = true;
    setIsSpinning(true);
    setRotation(spinRotation(rotation));
    timer.current = setTimeout(
      () => {
        setRound((n) => n + 1);
        setIsSpinning(false);
        spinning.current = false;
      },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 80 : 3200,
    );
  }

  return { rotation, round, isSpinning, spin };
}

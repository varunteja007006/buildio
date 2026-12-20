"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { useRef, useState } from "react";

import { useHousieGame } from "../hooks/use-housie-game";
import { HousieAutopilot } from "./housie-autopilot";
import { HousieCurrentNumber, HousieNumberBoard } from "./housie-draw-display";
import HousieVoiceControls from "./housie-voice-controls";

export default function HousieNumGenerator() {
  const game = useHousieGame();
  const [confirmReset, setConfirmReset] = useState(false);
  const nextButton = useRef<HTMLButtonElement>(null);
  const resetButton = useRef<HTMLButtonElement>(null);
  const cancelReset = useRef<HTMLButtonElement>(null);
  const controlsDisabled = game.loading || game.busy;

  return (
    <Card className="mx-auto w-full max-w-3xl shadow-lg">
      <CardHeader className="flex flex-col items-center">
        <CardTitle className="text-3xl font-bold">
          🎲 Housie Number Generator (1–100)
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-6">
        {game.loading ? (
          <p role="status">Loading your game…</p>
        ) : game.missingRoom ? (
          <div role="alert">
            <p>
              This room is unavailable. Shared rooms expire after seven days
              without activity. Check the link with your host.
            </p>
            <Button variant="link" onClick={() => window.location.assign("/")}>
              Start your own game
            </Button>
          </div>
        ) : (
          <>
            <section
              className="w-full rounded-lg border p-4"
              aria-label="Share room"
            >
              <p className="mb-3 text-sm text-muted-foreground">
                {game.isShared
                  ? game.isHost
                    ? "You are the host. Everyone with the link sees this board live."
                    : "You are watching live. Only the host can draw or reset."
                  : "Share before the first draw or at any point during the game. Players see the same numbers live."}
              </p>
              <Button
                variant="outline"
                onClick={game.share}
                disabled={controlsDisabled}
              >
                {game.isShared ? "Copy room link" : "Share room"}
              </Button>
              {game.shareUrl && (
                <input
                  aria-label="Room link"
                  readOnly
                  value={game.shareUrl}
                  onFocus={(event) => event.target.select()}
                  className="mt-3 w-full rounded-md border bg-background px-3 py-2 text-sm"
                />
              )}
              <p role="status" className="mt-2 text-sm text-muted-foreground">
                {game.shareStatus}
              </p>
            </section>
            <HousieVoiceControls number={game.numbers.at(-1)} />
            <HousieCurrentNumber number={game.numbers.at(-1)} animateDraw />
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {game.numbers.length === 100
                ? "All 100 numbers have been called."
                : `${game.numbers.length} of 100 numbers called`}
            </p>
            {game.isHost ? (
              <div className="flex gap-4">
                <Button
                  ref={nextButton}
                  onClick={game.draw}
                  disabled={
                    controlsDisabled ||
                    !!game.autopilot ||
                    game.numbers.length >= 100
                  }
                  className="px-6 text-lg"
                >
                  Next
                </Button>
                <Button
                  ref={resetButton}
                  variant="secondary"
                  onClick={() => setConfirmReset(true)}
                  disabled={
                    controlsDisabled ||
                    (game.numbers.length === 0 && !game.autopilot)
                  }
                  className="px-6 text-lg"
                >
                  Reset
                </Button>
              </div>
            ) : (
              <Button
                variant="link"
                onClick={() => window.location.assign("/")}
              >
                Start your own game
              </Button>
            )}
            <HousieAutopilot
              autopilot={game.autopilot}
              isHost={game.isHost}
              disabled={
                controlsDisabled ||
                (game.numbers.length >= 100 && !game.autopilot)
              }
              onChange={game.setAutopilot}
            />
            <HousieNumberBoard numbers={game.numbers} animateDraw />
          </>
        )}
        {game.error && (
          <p role="alert" className="text-sm text-destructive">
            {game.error}
          </p>
        )}
      </CardContent>
      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent
          initialFocus={cancelReset}
          finalFocus={() =>
            resetButton.current?.disabled
              ? nextButton.current
              : resetButton.current
          }
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Reset this game?</AlertDialogTitle>
            <AlertDialogDescription>
              {game.isShared
                ? "This clears the called numbers for everyone and pauses autopilot. Your room link stays the same."
                : "This clears the called numbers and the saved draw from this browser."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel ref={cancelReset}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                void game.reset();
                setConfirmReset(false);
              }}
            >
              Reset game
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

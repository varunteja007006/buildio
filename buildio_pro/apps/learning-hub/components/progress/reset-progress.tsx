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
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import { RotateCcw } from "lucide-react";
import { useState } from "react";

import { useProgress } from "@/hooks/use-progress";

/** Reset every progress row for the signed-in account (with confirmation). */
export function ResetProgress() {
  const { resetProgress } = useProgress();
  const [pending, setPending] = useState(false);

  const reset = async () => {
    setPending(true);
    try {
      await resetProgress();
    } finally {
      setPending(false);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button variant="outline" size="sm" disabled={pending}>
            <RotateCcw aria-hidden="true" /> Reset progress
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset all progress?</AlertDialogTitle>
          <AlertDialogDescription>
            This deletes every completed and in-progress module for your
            account across all devices. It cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => void reset()} disabled={pending}>
            {pending ? "Resetting…" : "Reset progress"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

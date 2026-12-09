"use client";

import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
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
import { useRef } from "react";

export type ParticipantAction =
  | {
      type: "kick";
      userId: Id<"santa_guests">;
      username: string;
      resetsDraw: boolean;
    }
  | {
      type: "transfer";
      userId: Id<"santa_guests">;
      username: string;
    };

export function ParticipantActionDialog({
  action,
  pending,
  onOpenChange,
  onConfirm,
  finalFocus,
}: Readonly<{
  action: ParticipantAction | null;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  finalFocus: () => HTMLElement | null;
}>) {
  const cancelButton = useRef<HTMLButtonElement>(null);
  const isKick = action?.type === "kick";

  return (
    <AlertDialog
      open={action !== null}
      onOpenChange={(open) => {
        if (!open && !pending) onOpenChange(false);
      }}
    >
      <AlertDialogContent initialFocus={cancelButton} finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {action
              ? isKick
                ? `Kick ${action.username}?`
                : `Make ${action.username} host?`
              : "Confirm participant action"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {action
              ? isKick
                ? action.resetsDraw
                  ? "The draw will be reset — everyone will need a new match."
                  : "This participant will be removed from the room."
                : "They’ll manage the draw, gift budget, and participants."
              : null}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel ref={cancelButton} disabled={pending}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant={isKick ? "destructive" : "default"}
            disabled={pending}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            {pending
              ? "Working…"
              : isKick
                ? "Kick participant"
                : "Transfer host"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

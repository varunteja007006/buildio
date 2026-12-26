"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import { useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";

import { getGameError } from "@/lib/game-error";

export function PlayerKickAction({
  roomCode,
  guest,
}: {
  roomCode: string;
  guest: { id: Id<"scribble_guests">; name: string };
}) {
  const { userToken } = useUserStore();
  const kickPlayer = useMutation(api.scribbleRooms.kickPlayer);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function kickGuest() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await kickPlayer({ roomCode, userToken, targetUserId: guest.id });
      setOpen(false);
      toast.success(`${guest.name} was removed from the room.`);
    } catch (cause) {
      setError(getGameError(cause, "Could not remove the guest. Try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!pending) {
          setError("");
          setOpen(nextOpen);
        }
      }}
    >
      <AlertDialogTrigger
        render={
          <Button
            size="sm"
            variant="outline"
            className="shrink-0 text-destructive hover:text-destructive"
            aria-label={`Remove ${guest.name} from the room`}
          >
            Kick
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Remove {guest.name} from the room?
          </AlertDialogTitle>
          <AlertDialogDescription>
            They will leave the participant list right away and can’t rejoin
            this room with their current profile.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => void kickGuest()}
          >
            {pending ? "Removing…" : "Remove guest"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

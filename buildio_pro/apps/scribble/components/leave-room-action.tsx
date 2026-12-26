"use client";

import { useRoomConfig } from "@workspace/game-ui/lib/room-config";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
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
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { getGameError } from "@/lib/game-error";

export function LeaveRoomAction({ roomCode }: { roomCode: string }) {
  const { userToken } = useUserStore();
  const { basePath } = useRoomConfig();
  const router = useRouter();
  const leaveRoom = useMutation(api.scribbleRooms.leaveRoom);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function leave() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await leaveRoom({ roomCode, userToken });
      setOpen(false);
      toast.success("You left the room.");
      router.push(`/${basePath}`);
    } catch (cause) {
      setError(getGameError(cause, "Could not leave the room. Try again."));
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
          <Button variant="outline" size="sm">
            Leave room
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave this room?</AlertDialogTitle>
          <AlertDialogDescription>
            You will be removed from the participant list, and any game in
            progress will continue without you. You can rejoin later with the
            room code.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Stay</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => void leave()}
          >
            {pending ? "Leaving…" : "Leave room"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

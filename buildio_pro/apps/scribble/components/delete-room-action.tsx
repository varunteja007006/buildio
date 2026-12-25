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

export function DeleteRoomAction({ roomCode }: { roomCode: string }) {
  const { userToken } = useUserStore();
  const { app, basePath } = useRoomConfig();
  const router = useRouter();
  const deleteRoom = useMutation(api.rooms.deleteRoom);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleDelete() {
    if (pending) return;
    setPending(true);
    try {
      const result = await deleteRoom({ app, userToken, roomCode });
      if (result.success) {
        setOpen(false);
        toast.success(result.message ?? "Room deleted.");
        router.push(`/${basePath}`);
      } else {
        toast.error(result.message ?? "Could not delete the room. Try again.");
      }
    } catch (cause) {
      console.error(cause);
      toast.error(getGameError(cause, "Could not delete the room. Try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && pending) return;
        setOpen(nextOpen);
      }}
    >
      <AlertDialogTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
          >
            Delete room
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this room?</AlertDialogTitle>
          <AlertDialogDescription>
            The room will be permanently deleted for everyone — drawings, chat
            messages, and scores included. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep room</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => void handleDelete()}
          >
            {pending ? "Deleting…" : "Delete room"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
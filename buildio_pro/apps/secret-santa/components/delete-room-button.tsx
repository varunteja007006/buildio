"use client";

import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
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
import { useMutation } from "convex/react";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

export function DeleteRoomButton({
  roomCode,
  userToken,
}: Readonly<{ roomCode: string; userToken: string }>) {
  const router = useRouter();
  const deleteRoom = useMutation(api.rooms.deleteRoom);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const triggerButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleDelete() {
    if (pending) return;
    setPending(true);
    try {
      const result = await deleteRoom({ app: "santa", userToken, roomCode });
      if (result.success) {
        toast.success(result.message ?? "Room deleted");
        setOpen(false);
        router.push("/rooms");
      } else {
        toast.error(result.message ?? "Failed to delete the room");
      }
    } catch (error) {
      console.error(error);
      toast.error(getErrorMessage(error, "Failed to delete the room"));
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && pending) return;
        setOpen(next);
      }}
    >
      <AlertDialogTrigger
        render={
          <Button
            ref={triggerButton}
            variant="outline"
            size="sm"
            className="h-9 cursor-pointer rounded-full text-destructive hover:text-destructive"
          >
            <Trash2 />
            Delete room
          </Button>
        }
      />
      <AlertDialogContent
        initialFocus={cancelButton}
        finalFocus={() =>
          triggerButton.current?.isConnected && !triggerButton.current.disabled
            ? triggerButton.current
            : null
        }
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this room?</AlertDialogTitle>
          <AlertDialogDescription>
            The room will be permanently deleted for everyone — participants,
            assignments, and messages included. This can’t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel ref={cancelButton} disabled={pending}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={(event) => {
              event.preventDefault();
              void handleDelete();
            }}
          >
            {pending ? "Deleting…" : "Delete room"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
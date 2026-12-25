"use client";

import { useRoomConfig } from "@workspace/game-ui/lib/room-config";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { useMutation } from "convex/react";
import { Trash2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export function DeleteRoomAction({ iconOnly = false }: { iconOnly?: boolean }) {
  const { app, basePath } = useRoomConfig();
  const { userToken } = useUserStore();
  const params = useParams<{ roomCode: string }>();
  const roomCode = params?.roomCode ?? "";
  const router = useRouter();
  const deleteRoom = useMutation(api.rooms.deleteRoom);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const handleDelete = async () => {
    if (!userToken || pending) return;
    setPending(true);
    try {
      const result = await deleteRoom({ app, userToken, roomCode });
      if (result.success) {
        toast.success(result.message || "Room deleted");
        setOpen(false);
        router.replace(`/${basePath}`);
      } else {
        toast.error(
          result.message || "Could not delete the room. Please try again.",
        );
      }
    } catch {
      toast.error("Could not delete the room. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !pending) setOpen(false);
      }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <AlertDialogTrigger
              render={
                <Button
                  variant="outline"
                  size={iconOnly ? "icon-lg" : "default"}
                  aria-label="Delete room"
                  className="cursor-pointer"
                  disabled={pending}
                >
                  <Trash2 aria-hidden="true" />
                  {!iconOnly && "Delete Room"}
                </Button>
              }
            />
          }
        />
        <TooltipContent>Delete room</TooltipContent>
      </Tooltip>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this room?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes the room for everyone. Stories, votes, and
            participants are removed. This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={(event) => {
              // Keep the dialog open while the mutation runs; close it
              // manually once the room is gone (same trick as
              // secret-santa's participant-action-dialog).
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

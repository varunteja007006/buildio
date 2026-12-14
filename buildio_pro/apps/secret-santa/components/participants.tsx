"use client";

import usePresence from "@convex-dev/presence/react";
import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { AutoHeight } from "@workspace/ui/components/animate-ui/primitives/effects/auto-height";
import { Card, CardContent, CardTitle } from "@workspace/ui/components/card";
import { useMutation, useQuery } from "convex/react";
import { TreePine } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  ParticipantActionDialog,
  type ParticipantAction,
} from "@/components/participant-action-dialog";
import { ParticipantCard } from "@/components/participant-card";
import { ParticipantWishlistDialog } from "@/components/participant-wishlist-dialog";

type WishlistParticipant = {
  user_id: Id<"santa_guests">;
  username: string;
};

export function Participants({
  roomCode,
  userToken,
}: Readonly<{ roomCode: string; userToken: string }>) {
  const { user } = useUserStore();

  const gameState = useQuery(api.secretSanta.getGameState, {
    roomCode,
    userToken,
  });
  const presence = usePresence(api.presence, `santa:${roomCode}`, userToken);
  const onlineUsers = presence
    ? new Set(
        presence.filter(({ online }) => online).map(({ userId }) => userId),
      )
    : undefined;

  const participants = gameState?.participants ?? [];
  const hostId = gameState?.room?.hostId;
  const isViewerHost = user?.success === true && hostId === user.id;

  const kickParticipant = useMutation(api.secretSanta.kickParticipant);
  const transferHost = useMutation(api.secretSanta.transferHost);
  const [confirmAction, setConfirmAction] = useState<ParticipantAction | null>(
    null,
  );
  const [pendingAction, setPendingAction] = useState<
    ParticipantAction["type"] | null
  >(null);
  const actionTrigger = useRef<HTMLButtonElement | null>(null);
  const participantsHeading = useRef<HTMLDivElement>(null);
  const [wishlistParticipant, setWishlistParticipant] =
    useState<WishlistParticipant | null>(null);

  function openAction(action: ParticipantAction) {
    const activeElement = document.activeElement;
    actionTrigger.current =
      activeElement instanceof HTMLButtonElement ? activeElement : null;
    setConfirmAction(action);
  }

  async function handleConfirmAction() {
    if (!confirmAction || pendingAction) return;
    const action = confirmAction;
    setPendingAction(action.type);
    try {
      if (action.type === "transfer") {
        await transferHost({
          roomCode,
          userToken,
          targetUserId: action.userId,
        });
        toast.success(`${action.username} is now the host`);
      } else {
        const result = await kickParticipant({
          roomCode,
          userToken,
          targetUserId: action.userId,
        });
        if (result.draw_reset) {
          toast.success(
            `${action.username} was kicked. The draw was reset — run it again 🎁`,
          );
        } else {
          toast.success(`${action.username} was kicked`);
        }
      }
      setPendingAction(null);
      setConfirmAction(null);
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          action.type === "transfer"
            ? "Failed to transfer the host role"
            : "Failed to kick the participant",
        ),
      );
      if (action.type === "kick") console.error(error);
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <Card className="gap-0 py-0">
      <div className="flex items-center gap-2 rounded-t-xl border-b bg-accent/60 px-4 py-3">
        <CardTitle
          ref={participantsHeading}
          tabIndex={-1}
          className="santa-card-heading w-full text-primary"
        >
          <TreePine />
          Around the tree
          <span className="ml-auto rounded-full bg-background px-2.5 py-0.5 font-sans text-xs font-semibold text-muted-foreground">
            {participants.length}
          </span>
        </CardTitle>
      </div>
      <CardContent className="px-4 py-0">
        <AutoHeight
          className="w-full"
          deps={[participants.length]}
          initial={false}
        >
          {participants.length === 0 ? (
            <p className="py-2 text-sm text-muted-foreground">
              Nobody yet — share the room code! 👋
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {participants.map((participant) => {
                const isHost = participant.user_id === hostId;
                const canManage = isViewerHost && !isHost;
                return (
                  <ParticipantCard
                    key={participant.user_id}
                    name={participant.username}
                    emojiId={participant.user_id}
                    emoji={participant.emoji}
                    online={onlineUsers?.has(participant.user_id)}
                    isHost={isHost}
                    actionsDisabled={pendingAction !== null}
                    onViewWishlist={
                      user?.success === true && participant.user_id !== user.id
                        ? () => setWishlistParticipant(participant)
                        : undefined
                    }
                    onTransferHost={
                      canManage
                        ? () =>
                            openAction({
                              type: "transfer",
                              userId: participant.user_id,
                              username: participant.username,
                            })
                        : undefined
                    }
                    onKick={
                      canManage && !participant.is_owner
                        ? () =>
                            openAction({
                              type: "kick",
                              userId: participant.user_id,
                              username: participant.username,
                              resetsDraw: gameState?.status === "drawn",
                            })
                        : undefined
                    }
                  />
                );
              })}
            </ul>
          )}
        </AutoHeight>
      </CardContent>
      <ParticipantWishlistDialog
        roomCode={roomCode}
        participant={wishlistParticipant}
        available={participants.some(
          ({ user_id }) => user_id === wishlistParticipant?.user_id,
        )}
        onClose={() => setWishlistParticipant(null)}
      />
      <ParticipantActionDialog
        action={confirmAction}
        pending={pendingAction !== null}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        onConfirm={() => void handleConfirmAction()}
        finalFocus={() =>
          actionTrigger.current?.isConnected && !actionTrigger.current.disabled
            ? actionTrigger.current
            : participantsHeading.current
        }
      />
    </Card>
  );
}

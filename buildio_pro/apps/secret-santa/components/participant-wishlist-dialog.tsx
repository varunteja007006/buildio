"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";

import { WishlistDialog } from "@/components/wishlist-dialog";

type Participant = { user_id: Id<"santa_guests">; username: string };

export function ParticipantWishlistDialog({
  roomCode,
  participant,
  onClose,
}: Readonly<{
  roomCode: string;
  participant: Participant | null;
  onClose: () => void;
}>) {
  const { userToken } = useUserStore();
  const items = useQuery(
    api.secretSanta.getParticipantWishlist,
    participant && userToken
      ? { roomCode, userToken, targetUserId: participant.user_id }
      : "skip",
  );

  return (
    <WishlistDialog
      open={participant !== null}
      onOpenChange={(open) => !open && onClose()}
      title={
        participant ? `${participant.username}'s letter to Santa` : "Wishlist"
      }
      description="Gift ideas shared with everyone in this room."
      items={items}
    />
  );
}

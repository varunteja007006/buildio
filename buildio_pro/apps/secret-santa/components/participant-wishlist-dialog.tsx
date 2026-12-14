"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { usePaginatedQuery } from "convex/react";

import { WishlistDialog } from "@/components/wishlist-dialog";

type Participant = { user_id: Id<"santa_guests">; username: string };

export function ParticipantWishlistDialog({
  roomCode,
  participant,
  available,
  onClose,
}: Readonly<{
  roomCode: string;
  participant: Participant | null;
  available: boolean;
  onClose: () => void;
}>) {
  const { userToken } = useUserStore();
  const { results, status, loadMore } = usePaginatedQuery(
    api.santaWishlists.participant,
    participant && available && userToken
      ? { roomCode, userToken, targetUserId: participant.user_id }
      : "skip",
    { initialNumItems: 20 },
  );

  return (
    <WishlistDialog
      open={participant !== null}
      onOpenChange={(open) => !open && onClose()}
      title={
        participant ? `${participant.username}'s letter to Santa` : "Wishlist"
      }
      description="Gift ideas shared with everyone in this room."
      items={
        available ? (status === "LoadingFirstPage" ? undefined : results) : null
      }
      loadingMore={status === "LoadingMore"}
      loadMore={
        status === "CanLoadMore" || status === "LoadingMore"
          ? () => loadMore(20)
          : undefined
      }
    />
  );
}

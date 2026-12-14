"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { usePaginatedQuery } from "convex/react";
import { Gift } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";

import { WishlistDialog } from "@/components/wishlist-dialog";
import { useLinkPreviews } from "@/hooks/use-link-previews";

export function RecipientWishlist({
  onOpen,
}: Readonly<{ onOpen: () => void }>) {
  const params = useParams<{ roomCode: string }>();
  const roomCode = params?.roomCode ?? "";
  const { userToken } = useUserStore();
  const [open, setOpen] = useState(false);
  const { results, status, loadMore } = usePaginatedQuery(
    api.santaWishlists.recipient,
    open && userToken ? { roomCode, userToken } : "skip",
    { initialNumItems: 20 },
  );
  const items = status === "LoadingFirstPage" ? undefined : results;

  useLinkPreviews(roomCode, userToken, items);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="mt-4 w-full"
        aria-haspopup="dialog"
        onClick={() => {
          onOpen();
          setOpen(true);
        }}
      >
        <Gift aria-hidden="true" />
        View wishlist items
      </Button>
      <WishlistDialog
        open={open}
        onOpenChange={setOpen}
        title="Their letter to Santa"
        description="Gift ideas for your match. Their name stays hidden here."
        items={items}
        loadingMore={status === "LoadingMore"}
        loadMore={
          status === "CanLoadMore" || status === "LoadingMore"
            ? () => loadMore(20)
            : undefined
        }
      />
    </>
  );
}

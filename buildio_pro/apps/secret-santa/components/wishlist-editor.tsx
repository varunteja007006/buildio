"use client";

import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { SANTA_WISHLIST_ITEM_LIMIT } from "@workspace/games-convex-backend/convex/lib/santaLimits";
import { FadePresence } from "@workspace/ui/components/animate-ui/primitives/effects/fade-presence";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { useMutation, usePaginatedQuery } from "convex/react";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { GiftIllustration } from "@/components/atoms/festive-art";
import { LetterStamp } from "@/components/atoms/letter-stamp";
import { WishlistLoading } from "@/components/atoms/wishlist-loading";
import { WishlistMore } from "@/components/atoms/wishlist-more";
import { WishItemForm } from "@/components/wish-item-form";
import { WishItemList } from "@/components/wish-item-list";
import { WishItemRow } from "@/components/wish-item-row";
import { useLinkPreviews } from "@/hooks/use-link-previews";

export function WishlistEditor() {
  const params = useParams<{ roomCode: string }>();
  const roomCode = params?.roomCode ?? "";
  const { userToken } = useUserStore();
  const title = useRef<HTMLDivElement>(null);
  const [removingIds, setRemovingIds] = useState<
    ReadonlySet<Id<"santa_room_wishlist_items">>
  >(new Set());

  const {
    results: items,
    status,
    loadMore,
  } = usePaginatedQuery(
    api.santaWishlists.mine,
    userToken ? { roomCode, userToken } : "skip",
    { initialNumItems: 20 },
  );
  const loading = status === "LoadingFirstPage";
  const hasMore = status === "CanLoadMore" || status === "LoadingMore";
  const addWishItem = useMutation(api.secretSanta.addWishItem);
  const updateWishItem = useMutation(api.secretSanta.updateWishItem);
  const removeWishItem = useMutation(api.secretSanta.removeWishItem);

  useLinkPreviews(roomCode, userToken, items);

  const handleRemove = async (
    itemId: Id<"santa_room_wishlist_items">,
    button: HTMLButtonElement,
  ) => {
    if (removingIds.has(itemId)) return;
    const { ownerDocument } = button;
    const hadFocus = ownerDocument.activeElement === button;
    const row = button.closest("li");
    const neighbors = [row?.nextElementSibling, row?.previousElementSibling];
    setRemovingIds((ids) => new Set([...ids, itemId]));
    try {
      await removeWishItem({
        roomCode,
        userToken,
        itemId,
      });
      const { activeElement } = ownerDocument;
      if (
        hadFocus &&
        (activeElement === button || activeElement === ownerDocument.body)
      ) {
        const next = neighbors
          .map((neighbor) =>
            neighbor?.querySelector<HTMLButtonElement>(
              "[data-wishlist-delete]:not([aria-disabled=true])",
            ),
          )
          .find(
            (candidate) =>
              candidate?.isConnected && !candidate.closest("[inert]"),
          );
        (next ?? title.current)?.focus();
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to remove item"));
      console.error(error);
    } finally {
      setRemovingIds((ids) => {
        const remaining = new Set(ids);
        remaining.delete(itemId);
        return remaining;
      });
    }
  };

  return (
    <Card className="santa-letter">
      <CardHeader>
        <CardTitle ref={title} tabIndex={-1} className="santa-card-heading">
          <LetterStamp />
          My Wishlist
        </CardTitle>
        <CardDescription>
          A few thoughtful hints for your Santa. Anyone who joins this room can
          see your list.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {!loading && (
          <p className="text-sm text-muted-foreground" role="status">
            {items.length}
            {hasMore ? "+" : ""} wishlist items. New items can be added when the
            list has fewer than {SANTA_WISHLIST_ITEM_LIMIT}.
          </p>
        )}
        <WishItemForm
          disabled={
            loading || hasMore || items.length >= SANTA_WISHLIST_ITEM_LIMIT
          }
          onSave={(itemText, itemLink) =>
            addWishItem({ roomCode, userToken, itemText, itemLink })
          }
        />

        <div
          className="max-h-96 overflow-y-auto overscroll-contain"
          tabIndex={0}
          aria-label="My wishlist items"
        >
          {loading && <WishlistLoading />}
          <div aria-busy={loading}>
            <FadePresence visible={!loading}>
              <WishItemList
                empty={
                  <div className="santa-wishlist-empty">
                    <GiftIllustration className="mx-auto mb-2 size-16" />
                    <p className="font-semibold">
                      Every lovely gift starts with a hint.
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Add something you love above — a small wish is welcome
                      too.
                    </p>
                  </div>
                }
              >
                {items.map((item) => (
                  <WishItemRow
                    key={item._id}
                    item={item}
                    linkLabel="Link"
                    editAction={
                      <WishItemForm
                        item={item}
                        onSave={(itemText, itemLink) =>
                          updateWishItem({
                            roomCode,
                            userToken,
                            itemId: item._id,
                            itemText,
                            itemLink,
                          })
                        }
                      />
                    }
                    onRemove={handleRemove}
                    removing={removingIds.has(item._id)}
                  />
                ))}
              </WishItemList>
              {hasMore && (
                <WishlistMore
                  loading={status === "LoadingMore"}
                  loadMore={() => loadMore(20)}
                />
              )}
            </FadePresence>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

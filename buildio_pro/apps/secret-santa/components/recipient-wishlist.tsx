"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { FadePresence } from "@workspace/ui/components/animate-ui/primitives/effects/fade-presence";
import { useQuery } from "convex/react";
import { useParams } from "next/navigation";

import { GiftIllustration } from "@/components/atoms/festive-art";
import { LetterStamp } from "@/components/atoms/letter-stamp";
import { WishlistLoading } from "@/components/atoms/wishlist-loading";
import { WishItemList } from "@/components/wish-item-list";
import { WishItemRow } from "@/components/wish-item-row";
import { useLinkPreviews } from "@/hooks/use-link-previews";

export function RecipientWishlist() {
  const params = useParams<{ roomCode: string }>();
  const roomCode = params?.roomCode ?? "";
  const { userToken } = useUserStore();

  const items = useQuery(
    api.secretSanta.getWishlistOfRecipient,
    userToken ? { roomCode, userToken } : "skip",
  );

  useLinkPreviews(roomCode, userToken, items);

  return (
    <section className="border-t border-dashed pt-4">
      <div className="mb-3">
        <h3 className="santa-card-heading">
          <LetterStamp />
          Their letter to Santa
        </h3>
        <p className="text-sm text-muted-foreground">
          A few hints for a thoughtful surprise.
        </p>
      </div>
      {items === undefined && <WishlistLoading />}
      <div aria-busy={items === undefined}>
        <FadePresence visible={items !== undefined}>
          <WishItemList
            empty={
              <div className="santa-wishlist-empty">
                <GiftIllustration className="mx-auto mb-2 size-14" />
                <p className="text-sm text-muted-foreground">
                  Their letter is still on its way. A thoughtful surprise is
                  welcome too.
                </p>
              </div>
            }
          >
            {items?.map((item) => (
              <WishItemRow key={item._id} item={item} linkLabel="View" />
            )) ?? []}
          </WishItemList>
        </FadePresence>
      </div>
    </section>
  );
}

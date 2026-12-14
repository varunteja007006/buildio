"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import type { ComponentProps } from "react";

import { GiftIllustration } from "@/components/atoms/festive-art";
import { LetterStamp } from "@/components/atoms/letter-stamp";
import { WishlistLoading } from "@/components/atoms/wishlist-loading";
import { WishlistMore } from "@/components/atoms/wishlist-more";
import { WishItemList } from "@/components/wish-item-list";
import { WishItemRow } from "@/components/wish-item-row";

export function WishlistDialog({
  open,
  onOpenChange,
  title,
  description,
  items,
  loadingMore,
  loadMore,
}: Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  items: ComponentProps<typeof WishItemRow>["item"][] | null | undefined;
  loadingMore?: boolean;
  loadMore?: () => void;
}>) {
  return (
    <Dialog animated open={open} onOpenChange={onOpenChange}>
      <DialogContent className="santa-letter flex h-[min(36rem,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b p-5 pr-12 text-left">
          <DialogTitle className="santa-card-heading min-w-0 wrap-anywhere">
            <LetterStamp />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5"
          tabIndex={0}
          aria-label="Wishlist items"
        >
          {items === undefined ? (
            <WishlistLoading />
          ) : items === null ? (
            <p role="status" className="text-sm text-muted-foreground">
              This wishlist is unavailable. They may have left the room.
            </p>
          ) : (
            <WishItemList
              empty={
                <div className="santa-wishlist-empty">
                  <GiftIllustration className="mx-auto mb-2 size-16" />
                  <p className="font-semibold">
                    A letter waiting to be written.
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Check back for gift ideas from your friend.
                  </p>
                </div>
              }
            >
              {items.map((item) => (
                <WishItemRow key={item._id} item={item} linkLabel="View" />
              ))}
            </WishItemList>
          )}
          {loadMore && (
            <WishlistMore loading={Boolean(loadingMore)} loadMore={loadMore} />
          )}
        </div>
        <DialogFooter className="shrink-0 border-t p-4" showCloseButton />
      </DialogContent>
    </Dialog>
  );
}

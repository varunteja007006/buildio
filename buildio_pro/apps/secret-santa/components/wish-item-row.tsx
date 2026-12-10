"use client";

import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { Button } from "@workspace/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { ExternalLink, Gift, Trash2 } from "lucide-react";
import { motion, useIsPresent, useReducedMotion } from "motion/react";
import type { ReactNode, Ref } from "react";

type WishItem = {
  _id: Id<"santa_room_wishlist_items">;
  item_text: string;
  item_link?: string | null;
  item_image?: string | null;
};

export function WishItemRow({
  item,
  ref,
  linkLabel,
  editAction,
  onRemove,
  removing = false,
}: Readonly<{
  item: WishItem;
  ref?: Ref<HTMLLIElement>;
  linkLabel: string;
  editAction?: ReactNode;
  onRemove?: (
    itemId: Id<"santa_room_wishlist_items">,
    button: HTMLButtonElement,
  ) => void;
  removing?: boolean;
}>) {
  const present = useIsPresent();
  const reduceMotion = useReducedMotion();

  return (
    <motion.li
      ref={ref}
      layout={reduceMotion ? false : "position"}
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
      transition={{
        duration: reduceMotion ? 0 : 0.14,
        layout: { duration: 0.24, ease: "easeOut" },
      }}
      inert={!present}
      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 rounded-xl border border-primary/15 bg-background/70 px-3 py-2 aria-busy:opacity-60 sm:gap-x-3 sm:px-3"
      aria-busy={removing}
    >
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-md border border-primary/10 bg-primary/5 text-primary"
      >
        {item.item_image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.item_image}
            alt=""
            loading="lazy"
            className="size-full rounded-[inherit] object-cover"
          />
        ) : (
          <Gift className="size-5" />
        )}
      </span>
      <span className="min-w-0 text-sm text-primary">
        <span className="block min-w-0 whitespace-normal wrap-anywhere font-medium">
          {item.item_text}
        </span>
        {item.item_link && (
          <Tooltip>
            <TooltipTrigger
              render={
                <a
                  href={item.item_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 max-w-full items-center gap-1 text-xs text-primary underline underline-offset-2 hover:opacity-80"
                  aria-label={`${linkLabel}: ${item.item_link}`}
                >
                  <ExternalLink className="size-3.5 shrink-0" />
                  <span className="truncate">{linkLabel}</span>
                </a>
              }
            />
            <TooltipContent className="max-w-[min(20rem,70vw)] break-all whitespace-normal">
              {item.item_link}
            </TooltipContent>
          </Tooltip>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        {editAction}
        {onRemove && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={(event) => onRemove(item._id, event.currentTarget)}
                  className="size-10 shrink-0 cursor-pointer hover:text-destructive"
                  aria-label="Delete item"
                  data-wishlist-delete=""
                  disabled={removing}
                  focusableWhenDisabled
                >
                  <Trash2 />
                </Button>
              }
            />
            <TooltipContent side="top">Delete</TooltipContent>
          </Tooltip>
        )}
      </span>
    </motion.li>
  );
}

"use client";

import { getErrorMessage } from "@workspace/game-ui/lib/convex-errors";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import { FieldError } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { ListPlus, Pencil } from "lucide-react";
import { useId, useRef, useState, type SubmitEvent } from "react";
import { toast } from "sonner";

import { getWishlistLinkError } from "@/lib/form-validation";

const labelClass =
  "w-16 shrink-0 border-r border-input px-2 text-sm text-muted-foreground sm:w-24 sm:px-3";
const inputClass =
  "rounded-none border-0 bg-transparent shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent";

export function WishItemForm({
  item,
  disabled = false,
  onSave,
}: Readonly<{
  item?: { item_text: string; item_link?: string };
  disabled?: boolean;
  onSave: (itemText: string, itemLink?: string) => Promise<null>;
}>) {
  const id = useId();
  const linkInput = useRef<HTMLInputElement>(null);
  const [linkError, setLinkError] = useState<string>();
  const nameInput = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [itemText, setItemText] = useState("");
  const [itemLink, setItemLink] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const submitDisabled = disabled || isSaving || !itemText.trim();

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitDisabled) return;

    const validationError = getWishlistLinkError(itemLink);
    setLinkError(validationError);
    if (validationError) {
      linkInput.current?.focus();
      return;
    }

    const form = event.currentTarget;
    const ownerDocument = form.ownerDocument;
    const startedWithoutFocus =
      ownerDocument.activeElement === ownerDocument.body;
    setIsSaving(true);
    try {
      await onSave(itemText, itemLink.trim() || undefined);
      setOpen(false);
      setItemText("");
      setItemLink("");
      const activeElement = ownerDocument.activeElement;
      if (
        !item &&
        (form.contains(activeElement) ||
          (startedWithoutFocus && activeElement === ownerDocument.body))
      ) {
        nameInput.current?.focus();
      }
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          item ? "Failed to save item" : "Failed to add item",
        ),
      );
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  }

  const form = (
    <form noValidate onSubmit={handleSubmit}>
      <div className="overflow-hidden rounded-xl border shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
        <div className="flex items-center">
          <label htmlFor={`${id}-name`} className={labelClass}>
            Name
          </label>
          <Input
            ref={nameInput}
            id={`${id}-name`}
            placeholder="Eg: A cozy blanket"
            value={itemText}
            onChange={(event) => setItemText(event.target.value)}
            maxLength={200}
            readOnly={disabled || isSaving}
            className={inputClass}
          />
        </div>
        <div className="flex items-center border-t border-input">
          <label htmlFor={`${id}-link`} className={labelClass}>
            Link
          </label>
          <Input
            ref={linkInput}
            id={`${id}-link`}
            aria-invalid={Boolean(linkError)}
            aria-describedby={linkError ? `${id}-link-error` : undefined}
            type="url"
            placeholder="Optional URL"
            value={itemLink}
            onChange={(event) => {
              setItemLink(event.target.value);
              setLinkError(undefined);
            }}
            maxLength={500}
            readOnly={disabled || isSaving}
            className={inputClass}
          />
        </div>
        {!item && (
          <Button
            type="submit"
            disabled={disabled || !itemText.trim()}
            aria-disabled={isSaving || undefined}
            className="w-full cursor-pointer rounded-none border-t aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
          >
            <ListPlus />
            {disabled
              ? "Wishlist limit reached"
              : isSaving
                ? "Adding…"
                : "Add to wishlist"}
          </Button>
        )}
      </div>
      {linkError && (
        <FieldError id={`${id}-link-error`} className="mt-2">
          {linkError}
        </FieldError>
      )}
      {item && (
        <DialogFooter className="mt-4">
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={submitDisabled}>
            {isSaving ? "Saving…" : "Save changes"}
          </Button>
        </DialogFooter>
      )}
    </form>
  );

  if (!item) return form;

  return (
    <Dialog
      animated
      open={open}
      onOpenChange={(nextOpen) => {
        if (isSaving) return;
        if (nextOpen) {
          setLinkError(undefined);
          setItemText(item.item_text);
          setItemLink(item.item_link ?? "");
        }
        setOpen(nextOpen);
      }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <DialogTrigger
              render={<Button type="button" variant="ghost" size="icon-sm" />}
              className="size-10 shrink-0 cursor-pointer"
              aria-label={`Edit ${item.item_text}`}
            />
          }
        >
          <Pencil />
        </TooltipTrigger>
        <TooltipContent>Edit item</TooltipContent>
      </Tooltip>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Edit wishlist item</DialogTitle>
          <DialogDescription>
            Update the name or optional link.
          </DialogDescription>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
}

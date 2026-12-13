"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { Input } from "@workspace/ui/components/input";
import { useMutation } from "convex/react";
import { Check, Ellipsis, X } from "lucide-react";
import React, { useRef, useState } from "react";
import { toast } from "sonner";

import {
  MemberPaymentDetails,
  type PaymentDetailsMember,
  type SavePaymentDetails,
} from "@/components/member-payment-details";

export function MembersCard({
  groupId,
  members,
  onSavePaymentDetails,
}: {
  groupId: string;
  members: PaymentDetailsMember[];
  onSavePaymentDetails: SavePaymentDetails;
}) {
  const addMember = useMutation(api.bills.addMember);
  const renameMember = useMutation(api.billEdits.renameMember);
  const removeMember = useMutation(api.billEdits.removeMember);

  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  const handleAdd = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setIsSubmitting(true);
    try {
      await addMember({
        groupId: groupId as Id<"bill_groups">,
        name: trimmed,
      });
      setName("");
      requestAnimationFrame(() => inputRef.current?.focus());
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to add the member",
      );
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEdit = (member: PaymentDetailsMember) => {
    setEditingId(member.id);
    setEditingName(member.name);
    requestAnimationFrame(() => editInputRef.current?.focus());
  };

  const saveEdit = async () => {
    if (isBusy || !editingId) return;
    const trimmed = editingName.trim();
    const previous = members.find((m) => m.id === editingId);
    if (!trimmed || trimmed === previous?.name) {
      setEditingId(null);
      return;
    }
    setIsBusy(true);
    try {
      await renameMember({
        memberId: editingId as Id<"bill_members">,
        name: trimmed,
      });
      setEditingId(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to rename the member",
      );
      console.error(error);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRemove = async (member: PaymentDetailsMember) => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await removeMember({ memberId: member.id });
      toast.success(`${member.name} removed`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to remove the member",
      );
      console.error(error);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-base">Members ({members.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 px-4">
        <ul className="divide-y rounded-md border">
          {members.map((member) =>
            editingId === member.id ? (
              <li
                key={member.id}
                className="flex min-h-16 items-center gap-2 px-3 py-2"
              >
                <Input
                  ref={editInputRef}
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onBlur={(event) => {
                    if (
                      !event.currentTarget.parentElement?.contains(
                        event.relatedTarget,
                      )
                    )
                      void saveEdit();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      saveEdit();
                    }
                    if (e.key === "Escape") {
                      setEditingId(null);
                    }
                  }}
                  disabled={isBusy}
                  aria-label="Member name"
                  className="h-11 min-w-0 flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Save name"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={saveEdit}
                  disabled={isBusy}
                  className="size-11 shrink-0 cursor-pointer text-muted-foreground"
                >
                  <Check />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Cancel renaming"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => setEditingId(null)}
                  className="size-11 shrink-0 cursor-pointer text-muted-foreground"
                >
                  <X />
                </Button>
              </li>
            ) : (
              <li
                key={member.id}
                className="flex min-h-16 items-center gap-2 px-3 py-2 text-sm"
              >
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium text-muted-foreground"
                  aria-hidden="true"
                >
                  {member.name.trim().charAt(0).toUpperCase() || "?"}
                </span>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  {member.name}
                </span>
                <MemberPaymentDetails
                  member={member}
                  onSave={onSavePaymentDetails}
                  className="size-11 shrink-0"
                />
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`More options for ${member.name}`}
                        disabled={isBusy}
                        className="size-11 shrink-0 cursor-pointer text-muted-foreground"
                      >
                        <Ellipsis />
                      </Button>
                    }
                  />
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      className="min-h-11"
                      onClick={() => startEdit(member)}
                    >
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      className="min-h-11"
                      onClick={() => handleRemove(member)}
                    >
                      Remove
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            ),
          )}
        </ul>
        <form onSubmit={handleAdd} className="flex min-w-0 items-center gap-2">
          <Input
            ref={inputRef}
            placeholder="Add a person…"
            aria-label="New member name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isSubmitting}
            className="h-11 min-w-0 flex-1"
          />
          <Button
            type="submit"
            disabled={isSubmitting || !name.trim()}
            className="min-h-11 cursor-pointer"
          >
            Add
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

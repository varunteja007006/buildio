"use client";

import { Button } from "@workspace/ui/components/button";
import { Checkbox } from "@workspace/ui/components/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import { ChevronDown, Users } from "lucide-react";
import React, { useId } from "react";

interface Member {
  id: string;
  name: string;
}

export function ParticipantPicker({
  members,
  selectedIds,
  onChange,
  disabled,
  invalid,
  labelledBy,
  describedBy,
  triggerRef,
  triggerId,
}: {
  members: Member[];
  selectedIds: Set<string>;
  onChange: (next: Set<string>) => void;
  disabled?: boolean;
  invalid?: boolean;
  labelledBy?: string;
  describedBy?: string;
  triggerRef?: React.Ref<HTMLButtonElement>;
  triggerId?: string;
}) {
  const pickerId = useId();
  const toggle = (memberId: string) => {
    const next = new Set(selectedIds);
    if (next.has(memberId)) {
      next.delete(memberId);
    } else {
      next.add(memberId);
    }
    onChange(next);
  };

  const label =
    selectedIds.size === members.length
      ? "Everyone"
      : `${selectedIds.size} of ${members.length}`;

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            id={triggerId}
            ref={triggerRef}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-invalid={invalid}
            aria-labelledby={
              labelledBy ? `${labelledBy} ${pickerId}-value` : undefined
            }
            aria-describedby={describedBy}
            className="h-11 w-full shrink-0 cursor-pointer justify-start gap-2 text-base md:text-sm"
          >
            <Users className="size-4" aria-hidden="true" />
            <span id={`${pickerId}-value`}>{label}</span>
            <ChevronDown
              className="ml-auto size-4 text-muted-foreground"
              aria-hidden="true"
            />
          </Button>
        }
      />
      <PopoverContent
        align="end"
        className="max-h-72 w-(--anchor-width) overflow-y-auto p-2"
      >
        <div className="space-y-1">
          {members.map((member) => (
            <label
              key={member.id}
              className="flex min-h-11 items-center gap-2 rounded-md px-2 py-1.5 text-sm [overflow-wrap:anywhere] hover:bg-muted"
            >
              <Checkbox
                checked={selectedIds.has(member.id)}
                onCheckedChange={() => toggle(member.id)}
              />
              {member.name}
            </label>
          ))}
        </div>
        <div className="mt-2 flex justify-between border-t pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11 cursor-pointer"
            onClick={() => onChange(new Set(members.map((m) => m.id)))}
          >
            Everyone
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11 cursor-pointer text-muted-foreground"
            onClick={() => onChange(new Set())}
          >
            None
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

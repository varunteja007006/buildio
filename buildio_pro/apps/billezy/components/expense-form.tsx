"use client";

import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import React, { useId, useRef, useState } from "react";

import { ParticipantPicker } from "@/components/participant-picker";
import { parseAmountToCents } from "@/lib/settlement";

interface Member {
  id: string;
  name: string;
}

export interface ExpenseFormValues {
  description: string;
  amountCents: number;
  participantIds: Set<string>;
}

/** Add/edit form for a single expense, shared by both flows. */
export function ExpenseForm({
  members,
  currency,
  initialValues,
  submitLabel,
  isSubmitting,
  onSubmit,
  onCancel,
}: {
  members: Member[];
  currency: string;
  initialValues: {
    description: string;
    amount: string;
    participantIds: Set<string>;
  };
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (values: ExpenseFormValues) => void | Promise<void>;
  onCancel: () => void;
}) {
  const descriptionRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const participantRef = useRef<HTMLButtonElement>(null);
  const formId = useId();
  const [description, setDescription] = useState(initialValues.description);
  const [amount, setAmount] = useState(initialValues.amount);
  const [participantIds, setParticipantIds] = useState<Set<string>>(
    initialValues.participantIds,
  );
  const [errors, setErrors] = useState({
    description: "",
    amount: "",
    participants: "",
  });

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const amountCents = parseAmountToCents(amount);
    const nextErrors = {
      description: description.trim() ? "" : "Enter an expense description.",
      amount: Number.isNaN(amountCents)
        ? "Enter a positive amount with up to two decimal places."
        : "",
      participants:
        participantIds.size === 0 ? "Pick who shares this expense." : "",
    };
    setErrors(nextErrors);
    if (nextErrors.description) {
      descriptionRef.current?.focus();
      return;
    }
    if (nextErrors.amount) {
      amountRef.current?.focus();
      return;
    }
    if (nextErrors.participants) {
      participantRef.current?.focus();
      return;
    }
    await onSubmit({ description, amountCents, participantIds });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 grid grid-cols-1 gap-4 rounded-lg border bg-muted/30 p-4 sm:grid-cols-2"
    >
      <div className="grid min-w-0 content-start gap-2 sm:col-span-2">
        <Label htmlFor={`${formId}-description`}>Description</Label>
        <Input
          id={`${formId}-description`}
          ref={descriptionRef}
          autoFocus
          placeholder="e.g. Bus tickets"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (e.target.value.trim())
              setErrors((current) => ({ ...current, description: "" }));
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              amountRef.current?.focus();
            }
          }}
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={
            errors.description ? `${formId}-description-error` : undefined
          }
          enterKeyHint="next"
          className="h-11 bg-background"
        />
        {errors.description && (
          <p
            id={`${formId}-description-error`}
            className="text-xs text-destructive"
          >
            {errors.description}
          </p>
        )}
      </div>
      <div className="grid min-w-0 content-start gap-2">
        <Label htmlFor={`${formId}-amount`}>Amount ({currency})</Label>
        <Input
          id={`${formId}-amount`}
          ref={amountRef}
          inputMode="decimal"
          placeholder={currency}
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            if (!Number.isNaN(parseAmountToCents(e.target.value)))
              setErrors((current) => ({ ...current, amount: "" }));
          }}
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.amount)}
          aria-describedby={
            errors.amount ? `${formId}-amount-error` : undefined
          }
          className="h-11 bg-background font-mono"
        />
        {errors.amount && (
          <p id={`${formId}-amount-error`} className="text-xs text-destructive">
            {errors.amount}
          </p>
        )}
      </div>
      <div className="grid min-w-0 content-start gap-2">
        <Label
          id={`${formId}-participants-label`}
          htmlFor={`${formId}-participants`}
        >
          Participants
        </Label>
        <ParticipantPicker
          triggerId={`${formId}-participants`}
          triggerRef={participantRef}
          members={members}
          selectedIds={participantIds}
          onChange={(next) => {
            setParticipantIds(next);
            if (next.size)
              setErrors((current) => ({ ...current, participants: "" }));
          }}
          disabled={isSubmitting}
          invalid={Boolean(errors.participants)}
          labelledBy={`${formId}-participants-label`}
          describedBy={
            errors.participants ? `${formId}-participants-error` : undefined
          }
        />
        {errors.participants && (
          <p
            id={`${formId}-participants-error`}
            className="text-xs text-destructive"
          >
            {errors.participants}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t pt-4 sm:col-span-2">
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={onCancel}
          className="min-h-11 flex-1 cursor-pointer sm:flex-none"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="min-h-11 flex-1 cursor-pointer border border-primary-foreground/20 shadow-xs sm:flex-none"
        >
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

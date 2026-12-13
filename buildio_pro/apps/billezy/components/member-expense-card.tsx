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
import { useMutation, usePaginatedQuery } from "convex/react";
import { Ellipsis, Pencil, Plus, Tag, Trash2, UserRound } from "lucide-react";
import React, { useRef, useState } from "react";
import { toast } from "sonner";

import { ExpenseForm } from "@/components/expense-form";
import { ParticipantShare } from "@/components/participant-share";
import { formatMoney } from "@/lib/settlement";

interface Member {
  id: string;
  name: string;
}

interface Expense {
  id: string;
  description: string;
  amountCents: number;
  payerId: string;
  participantIds: string[];
}

export function MemberExpenseCard({
  groupId,
  member,
  members,
  totalCents,
  currency,
  onDeleteExpense,
}: {
  groupId: string;
  member: Member;
  members: Member[];
  totalCents?: number;
  currency: string;
  onDeleteExpense: (expenseId: string) => void;
}) {
  const {
    results: expenses,
    status,
    loadMore,
  } = usePaginatedQuery(
    api.billHistory.expenses,
    {
      groupId: groupId as Id<"bill_groups">,
      payerId: member.id as Id<"bill_members">,
    },
    { initialNumItems: 10 },
  );
  const addExpense = useMutation(api.bills.addExpense);
  const updateExpense = useMutation(api.billEdits.updateExpense);
  const addButtonRef = useRef<HTMLButtonElement>(null);

  const [isAdding, setIsAdding] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [formCurrency, setFormCurrency] = useState(currency);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const openForm = (expense?: Expense) => {
    setFormCurrency(currency);
    setEditingExpense(expense ?? null);
    setIsAdding(true);
  };

  const closeForm = () => {
    setIsAdding(false);
    setEditingExpense(null);
    requestAnimationFrame(() => addButtonRef.current?.focus());
  };

  const handleSubmit = async (values: {
    description: string;
    amountCents: number;
    participantIds: Set<string>;
  }) => {
    setIsSubmitting(true);
    try {
      if (editingExpense) {
        await updateExpense({
          groupId: groupId as Id<"bill_groups">,
          expenseId: editingExpense.id as Id<"bill_expenses">,
          expectedCurrency: formCurrency,
          description: values.description,
          amountCents: values.amountCents,
          participantIds: [...values.participantIds] as Id<"bill_members">[],
        });
        toast.success("Expense updated");
      } else {
        await addExpense({
          groupId: groupId as Id<"bill_groups">,
          expectedCurrency: formCurrency,
          description: values.description,
          amountCents: values.amountCents,
          payerId: member.id as Id<"bill_members">,
          participantIds: [...values.participantIds] as Id<"bill_members">[],
        });
      }
      closeForm();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save the expense",
      );
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const memberNameById = new Map(members.map((m) => [m.id, m.name]));

  return (
    <Card className="gap-2 py-4">
      <CardHeader className="px-4">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          <span className="flex min-w-0 items-center gap-2 break-words">
            <UserRound className="size-5 text-muted-foreground" />
            {member.name}
          </span>
          <span className="flex items-center gap-1.5 font-mono text-sm font-semibold text-muted-foreground">
            <Tag className="size-4" />
            {totalCents === undefined ? "…" : formatMoney(totalCents, currency)}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1 px-4">
        {status === "LoadingFirstPage" && (
          <p role="status">Loading expenses…</p>
        )}
        <ul className="divide-y">
          {expenses.map((expense) => (
            <li key={expense.id} className="flex items-center gap-3 py-4">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="[overflow-wrap:anywhere] text-sm font-medium">
                  {expense.description}
                </p>
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="flex shrink-0 items-center gap-1 font-mono text-sm">
                    <Tag
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    {formatMoney(expense.amountCents, currency)}
                  </span>
                  <ParticipantShare
                    count={expense.participantIds.length}
                    total={members.length}
                    names={expense.participantIds
                      .map((id) => memberNameById.get(id))
                      .filter(Boolean)
                      .join(", ")}
                  />
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`More options for ${expense.description}`}
                      className="size-11 shrink-0 cursor-pointer text-muted-foreground"
                    >
                      <Ellipsis />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    className="min-h-11"
                    onClick={() => openForm(expense)}
                  >
                    <Pencil aria-hidden="true" /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    className="min-h-11"
                    onClick={() => onDeleteExpense(expense.id)}
                  >
                    <Trash2 aria-hidden="true" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>

        {(status === "CanLoadMore" || status === "LoadingMore") && (
          <Button
            variant="outline"
            disabled={status === "LoadingMore"}
            onClick={() => loadMore(10)}
          >
            Load older expenses
          </Button>
        )}

        {isAdding ? (
          <>
            {formCurrency !== currency && (
              <p className="text-sm text-destructive" role="alert">
                Group currency changed. Cancel and reopen this form before
                saving.
              </p>
            )}
            <ExpenseForm
              key={editingExpense?.id ?? "new"}
              members={members}
              currency={formCurrency}
              initialValues={
                editingExpense
                  ? {
                      description: editingExpense.description,
                      amount: String(editingExpense.amountCents / 100),
                      participantIds: new Set(editingExpense.participantIds),
                    }
                  : {
                      description: "",
                      amount: "",
                      participantIds: new Set(members.map((m) => m.id)),
                    }
              }
              submitLabel={editingExpense ? "Save expense" : "Add expense"}
              isSubmitting={isSubmitting}
              onSubmit={handleSubmit}
              onCancel={closeForm}
            />
          </>
        ) : (
          <Button
            ref={addButtonRef}
            type="button"
            onClick={() => openForm()}
            aria-label={`Add expense paid by ${member.name}`}
            className="mt-3 min-h-11 w-full cursor-pointer border border-primary-foreground/20 shadow-xs"
          >
            <Plus className="size-4" aria-hidden="true" /> Add expense
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

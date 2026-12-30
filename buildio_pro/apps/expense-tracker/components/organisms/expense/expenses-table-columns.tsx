import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@workspace/ui/lib/data-table-features";

import { selectionColumn } from "@/components/molecules/selection-column";

import {
  ExpenseDeleteDialog,
  ExpenseDetailsComponent,
  ExpenseFormComponent,
} from ".";
import type { ExpenseRecord } from "./expense-table-types";

export const expenseColumns: ColumnDef<DataTableFeatures, ExpenseRecord>[] = [
  selectionColumn<ExpenseRecord>(),
  {
    accessorKey: "name",
    header: "Name",
  },
  { accessorKey: "amount", header: "Amount" },
  {
    accessorKey: "category",
    header: "Category",
    cell: ({ row }) => {
      return row.original.category?.name || "-";
    },
  },
  {
    accessorKey: "budget",
    header: "Budget",
    cell: ({ row }) => {
      return row.original.budget?.name || "-";
    },
  },
  {
    accessorKey: "date",
    header: "Transaction Date",
    cell: ({ row }) => {
      const val = row.original.date;
      return new Date(val).toLocaleDateString();
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const expense = row.original;

      return (
        <div className="flex justify-start gap-2">
          <ExpenseDetailsComponent expenseId={expense.id} />
          <ExpenseFormComponent
            mode="edit"
            initialValues={{
              name: expense.name,
              amount: expense.amount.toString(),
              categoryId: expense.category?.id,
              budgetId: expense.budget?.id,
              isRecurring: expense.isRecurring,
            }}
            expenseId={expense.id}
          />
          <ExpenseDeleteDialog expenseId={expense.id} />
        </div>
      );
    },
    enableSorting: false,
  },
];

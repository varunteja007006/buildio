"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@workspace/ui/lib/data-table-features";

import { ErrorScreen } from "@/components/atoms/error-screen";
import { selectionColumn } from "@/components/molecules/selection-column";
import { RecordTable } from "@/components/organisms/record-table";
import { useDeleteIncomes, useIncomeList } from "@/hooks";
import { useRecordTable } from "@/hooks/use-record-table";
import { useTablePagination } from "@/hooks/use-table-pagination";

import { IncomeDeleteDialog, IncomeDetails, IncomeForm } from ".";

type IncomeRecord = {
  id: string;
  name: string | null;
  amount: number;
  createdAt: Date;
  sourceId?: string | null;
};

const columns: ColumnDef<DataTableFeatures, IncomeRecord>[] = [
  selectionColumn<IncomeRecord>(),
  {
    accessorKey: "name",
    header: "Name",
  },
  { accessorKey: "description", header: "Description" },
  {
    accessorKey: "createdAt",
    header: "Created At",
    cell: ({ row }) => {
      const val = row.original.createdAt;
      return new Date(val).toLocaleDateString();
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const income = row.original;
      return (
        <div className="flex justify-start gap-2">
          <IncomeDetails incomeId={income.id} />
          <IncomeForm
            mode="edit"
            incomeId={income.id}
            initialValues={{
              name: income.name || "",
              amount: String(income.amount),
              sourceId: income.sourceId || undefined,
            }}
          />
          <IncomeDeleteDialog incomeId={income.id} />
        </div>
      );
    },
    enableSorting: false,
  },
];

export const IncomeListTable = () => {
  const { limit, page } = useTablePagination();

  const { data, isLoading, isError } = useIncomeList({
    limit,
    page,
  });

  const incomes = data?.data || [];
  const totalPages = data?.meta?.totalPages ?? 0;

  const records: IncomeRecord[] = incomes.map((income) => ({
    id: income.id,
    name: income.name,
    amount: income.amount,
    createdAt: income.transactionDate,
    sourceId: income.sourceId,
  }));

  const table = useRecordTable({
    data: records,
    columns,
    pageCount: totalPages,
  });

  const deleteSelected = useDeleteIncomes({
    onSuccess: table.resetRowSelection,
  });

  if (isError) {
    return <ErrorScreen />;
  }

  return (
    <RecordTable
      table={table}
      isLoading={isLoading}
      loadingTitle="Loading income records..."
      onDelete={(incomeIds) => deleteSelected.mutate({ incomeIds })}
    />
  );
};

"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@workspace/ui/lib/data-table-features";

import { ErrorScreen } from "@/components/atoms/error-screen";
import { selectionColumn } from "@/components/molecules/selection-column";
import { RecordTable } from "@/components/organisms/record-table";
import { useDeleteMultipleIncomeSource, useIncomeSourceList } from "@/hooks";
import { useRecordTable } from "@/hooks/use-record-table";
import { useTablePagination } from "@/hooks/use-table-pagination";

import {
  IncomeSourceDeleteDialog,
  IncomeSourceDetails,
  IncomeSourceForm,
} from ".";

type IncomeSource = {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
};

const columns: ColumnDef<DataTableFeatures, IncomeSource>[] = [
  selectionColumn<IncomeSource>(),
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
      const sourceId = row.original.id;
      return (
        <div className="flex justify-start gap-2">
          <IncomeSourceDetails sourceId={sourceId} />

          <IncomeSourceForm
            mode="edit"
            sourceId={sourceId}
            initialValues={{
              name: row.original.name,
              description: row.original.description || "",
            }}
          />

          <IncomeSourceDeleteDialog sourceId={sourceId} />
        </div>
      );
    },
    enableSorting: false,
  },
];

export const IncomeSourceListTable = () => {
  const { limit, page } = useTablePagination();

  const { data, isLoading, isError } = useIncomeSourceList({
    limit,
    page,
  });

  const sources = data?.data || [];
  const totalPages = data?.meta?.totalPages ?? 0;

  const table = useRecordTable({
    data: sources,
    columns,
    pageCount: totalPages,
  });

  const deleteSelected = useDeleteMultipleIncomeSource({
    onSuccess: table.resetRowSelection,
  });

  if (isError) {
    return <ErrorScreen />;
  }

  return (
    <RecordTable
      table={table}
      isLoading={isLoading}
      loadingTitle="Loading income sources..."
      onDelete={(sourceIds) => deleteSelected.mutate({ sourceIds })}
    />
  );
};

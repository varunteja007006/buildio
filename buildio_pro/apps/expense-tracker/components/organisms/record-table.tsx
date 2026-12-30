import type { ReactTable } from "@tanstack/react-table";
import type { DataTableFeatures } from "@workspace/ui/lib/data-table-features";
import { DataTable } from "@workspace/ui/components/data-table/data-table";
import { DataTableAdvancedToolbar } from "@workspace/ui/components/data-table/data-table-advanced-toolbar";
import type { ReactNode } from "react";

import { FloatingLoader } from "@/components/atoms/loaders/floating-loader";
import { BulkDeleteActionBar } from "@/components/molecules/bulk-delete-action-bar";

type RecordTableProps<T extends { id: string }> = {
  table: ReactTable<DataTableFeatures, T>;
  isLoading: boolean;
  loadingTitle: string;
  onDelete: (ids: string[]) => void;
  children?: ReactNode;
};

export function RecordTable<T extends { id: string }>({
  table,
  isLoading,
  loadingTitle,
  onDelete,
  children,
}: RecordTableProps<T>) {
  return (
    <>
      <DataTable
        table={table}
        actionBar={<BulkDeleteActionBar table={table} onDelete={onDelete} />}
      >
        <DataTableAdvancedToolbar table={table}>
          {children}
        </DataTableAdvancedToolbar>
      </DataTable>
      <FloatingLoader open={isLoading} title={loadingTitle} />
    </>
  );
}

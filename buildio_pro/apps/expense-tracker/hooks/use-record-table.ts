import type { ColumnDef, RowData } from "@tanstack/react-table";
import type { DataTableFeatures } from "@workspace/ui/lib/data-table-features";
import { useDataTable } from "@workspace/ui/hooks/use-data-table";
import { useEffect } from "react";

type RecordTableOptions<T extends RowData> = {
  data: T[];
  columns: ColumnDef<DataTableFeatures, T>[];
  pageCount: number;
};

export function useRecordTable<T extends { id: string }>(
  options: RecordTableOptions<T>,
) {
  const { table } = useDataTable({
    ...options,
    getRowId: (record) => record.id,
  });
  const { pageIndex, pageSize } = table.state.pagination;

  // Bulk actions apply only to the current server-side page.
  useEffect(() => {
    table.resetRowSelection();
  }, [table, pageIndex, pageSize]);

  return table;
}

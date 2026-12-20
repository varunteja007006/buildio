import type { ColumnDef } from "@tanstack/react-table";
import { useDataTable } from "@workspace/ui/hooks/use-data-table";
import { useEffect } from "react";

type RecordTableOptions<T> = {
  data: T[];
  columns: ColumnDef<T>[];
  pageCount: number;
};

export function useRecordTable<T extends { id: string }>(
  options: RecordTableOptions<T>,
) {
  const { table } = useDataTable({
    ...options,
    getRowId: (record) => record.id,
  });
  const { pageIndex, pageSize } = table.getState().pagination;

  // Bulk actions apply only to the current server-side page.
  useEffect(() => {
    table.resetRowSelection();
  }, [table, pageIndex, pageSize]);

  return table;
}

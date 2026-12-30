import type { Table } from "@tanstack/react-table";
import type { DataTableFeatures } from "@workspace/ui/lib/data-table-features";
import { ActionBar } from "@workspace/ui/components/action-bar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import { Trash2 } from "lucide-react";
import React from "react";

type BulkDeleteProps<T extends { id: string }> = {
  table: Table<DataTableFeatures, T>;
  onDelete: (ids: string[]) => void;
};

export function BulkDeleteActionBar<T extends { id: string }>({
  table,
  onDelete,
}: BulkDeleteProps<T>) {
  const rows = table.getFilteredSelectedRowModel().rows;
  const onOpenChange = React.useCallback(
    (open: boolean) => {
      if (!open) {
        table.resetRowSelection();
      }
    },
    [table],
  );

  return (
    <ActionBar open={rows.length > 0} onOpenChange={onOpenChange}>
      <p className="text-sm">Delete {rows.length} selected items</p>

      <AlertDialog>
        <AlertDialogTrigger
          render={
            <Button
              variant="destructive"
              size="sm"
              aria-label="Delete selected items"
              disabled={rows.length === 0}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          }
        />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete the selected items. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              render={
                <Button variant="outline" size="sm">
                  Cancel
                </Button>
              }
            />
            <AlertDialogAction
              render={
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => onDelete(rows.map((row) => row.original.id))}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete {rows.length} items
                </Button>
              }
            />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ActionBar>
  );
}

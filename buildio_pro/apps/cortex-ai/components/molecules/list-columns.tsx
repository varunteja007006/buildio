import { Button } from "@workspace/ui/components/button";

import type { Column } from "@/components/data-table";
import { TrashButtons } from "@/components/molecules/trash-buttons";
import type { ListStatus } from "@/hooks/use-list-filters";
import type { TrashActions } from "@/hooks/use-trash-actions";

type NamedItem = { name: string; description: string | null };

export const nameColumn: Column<NamedItem> = {
  header: "Name",
  accessor: (item) => (
    <div>
      <div className="font-medium">{item.name}</div>
      <div className="max-w-sm truncate text-xs text-muted-foreground">
        {item.description || "No description"}
      </div>
    </div>
  ),
};

export const updatedColumn: Column<{ updatedAt: string }> = {
  header: "Updated",
  accessor: (item) => (
    <span className="text-muted-foreground">
      {new Date(item.updatedAt).toLocaleDateString()}
    </span>
  ),
  headClassName: "hidden sm:table-cell",
  cellClassName: "hidden sm:table-cell",
};

export type EditActions<T> = {
  status: ListStatus;
  onEdit: (item: T) => void;
  actions: TrashActions;
};

export function editActionsColumn<T extends { id: string; name: string }>(
  { status, onEdit, actions }: EditActions<T>,
  deleteVariant: "ghost" | "destructive" = "ghost",
): Column<T> {
  return {
    header: "",
    accessor: (item) => (
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={() => onEdit(item)}>
          {status === "active" ? "Edit" : "View"}
        </Button>
        <TrashButtons
          item={item}
          status={status}
          actions={actions}
          deleteVariant={deleteVariant}
        />
      </div>
    ),
    cellClassName: "text-right",
  };
}

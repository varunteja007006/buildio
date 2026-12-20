import { Button } from "@workspace/ui/components/button";

import type { ListStatus } from "@/hooks/use-list-filters";
import type { TrashActions } from "@/hooks/use-trash-actions";

type Props = {
  item: { id: string; name: string };
  status: ListStatus;
  actions: TrashActions;
  deleteVariant?: "ghost" | "destructive";
};

export function TrashButtons({
  item,
  status,
  actions,
  deleteVariant = "ghost",
}: Props) {
  if (status === "active") {
    return (
      <Button
        variant={deleteVariant}
        size="sm"
        onClick={() => actions.onDelete(item)}
        disabled={actions.deletePending}
      >
        Delete
      </Button>
    );
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => actions.onRestore(item.id)}
      >
        Restore
      </Button>
      <Button
        variant={deleteVariant}
        size="sm"
        onClick={() => actions.onPermanentDelete(item)}
        disabled={actions.permanentDeletePending}
      >
        Delete permanently
      </Button>
    </>
  );
}

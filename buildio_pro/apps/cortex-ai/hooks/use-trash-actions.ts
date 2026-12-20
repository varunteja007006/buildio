import { useState } from "react";

type Item = { id: string; name: string };
type DeleteMutation = {
  isPending: boolean;
  mutate: (id: string, options: { onSuccess: () => void }) => void;
};

type TrashOptions = {
  label: string;
  remove: DeleteMutation;
  permanent: DeleteMutation;
  restore: { mutate: (id: string) => void };
};

export function useTrashActions({
  label,
  remove,
  permanent,
  restore,
}: TrashOptions) {
  const [target, setTarget] = useState<{
    item: Item;
    permanent: boolean;
  } | null>(null);
  const mutation = target?.permanent ? permanent : remove;

  function close() {
    setTarget(null);
  }

  return {
    actions: {
      onDelete: (item: Item) => setTarget({ item, permanent: false }),
      onPermanentDelete: (item: Item) => setTarget({ item, permanent: true }),
      onRestore: (id: string) => restore.mutate(id),
      deletePending: remove.isPending,
      permanentDeletePending: permanent.isPending,
    },
    dialogProps: {
      open: target !== null,
      onOpenChange: (open: boolean) => {
        if (!open) close();
      },
      title: target?.permanent
        ? `Delete ${label} permanently?`
        : `Move ${label} to trash?`,
      description: target?.permanent
        ? `This permanently deletes "${target.item.name}". This cannot be undone.`
        : target
          ? `"${target.item.name}" moves to trash and can be restored from the Deleted tab.`
          : "",
      isPending: mutation.isPending,
      onConfirm: () => {
        if (target) mutation.mutate(target.item.id, { onSuccess: close });
      },
    },
  };
}

export type TrashActions = ReturnType<typeof useTrashActions>["actions"];

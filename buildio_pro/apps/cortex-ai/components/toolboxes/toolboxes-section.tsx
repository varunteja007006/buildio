"use client";

import { Button } from "@workspace/ui/components/button";
import { Plus } from "lucide-react";
import { useState } from "react";

import {
  useCreateToolbox,
  useDeleteToolbox,
  usePermanentlyDeleteToolbox,
  useRestoreToolbox,
  useSetToolboxTools,
  useToolboxes,
  useUpdateToolbox,
} from "@/api/toolboxes/query";
import type { Toolbox, ToolboxInput } from "@/api/toolboxes/types";
import { DataTable } from "@/components/data-table";
import { DeleteDialog } from "@/components/documents/delete-dialog";
import { PaginationFooter } from "@/components/molecules/pagination-footer";
import { StatusFilter } from "@/components/molecules/status-filter";
import { getToolboxColumns } from "@/components/toolboxes/toolbox-columns";
import {
  emptyToolboxForm,
  ToolboxDialog,
  toolboxFormFromToolbox,
  type ToolboxFormState,
} from "@/components/toolboxes/toolbox-dialog";
import { useListFilters } from "@/hooks/use-list-filters";
import { useTrashActions } from "@/hooks/use-trash-actions";

const PAGE_SIZE = 10;

export function ToolboxesSection() {
  const { page, setPage, status, changeStatus } = useListFilters();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Toolbox | null>(null);
  const [form, setForm] = useState<ToolboxFormState>(emptyToolboxForm);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useToolboxes(page, PAGE_SIZE, status);
  const create = useCreateToolbox();
  const update = useUpdateToolbox();
  const setTools = useSetToolboxTools();
  const remove = useDeleteToolbox();
  const restore = useRestoreToolbox();
  const permanent = usePermanentlyDeleteToolbox();
  const { actions, dialogProps } = useTrashActions({
    label: "toolbox",
    remove,
    permanent,
    restore,
  });

  const toolboxes = data?.toolboxes ?? [];

  const openCreate = () => {
    setError(null);
    setForm(emptyToolboxForm);
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (toolbox: Toolbox) => {
    setError(null);
    setForm(toolboxFormFromToolbox(toolbox));
    setEditing(toolbox);
    setDialogOpen(true);
  };
  const closeDialog = () => {
    if (!create.isPending && !update.isPending) setDialogOpen(false);
  };
  const save = async () => {
    const input: ToolboxInput = {
      name: form.name.trim(),
      description: form.description.trim(),
    };
    if (!input.name) {
      setError("Name is required.");
      return;
    }
    try {
      const result = editing
        ? await update.mutateAsync({ id: editing.id, input })
        : await create.mutateAsync(input);
      const toolboxId = editing?.id ?? result.toolbox.id;
      await setTools.mutateAsync({ id: toolboxId, toolKeys: form.toolKeys });
      setDialogOpen(false);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to save toolbox.",
      );
    }
  };

  const columns = getToolboxColumns({
    status,
    onEdit: openEdit,
    actions,
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button onClick={openCreate} disabled={status === "deleted"}>
          <Plus data-icon="inline-start" /> New toolbox
        </Button>
        <StatusFilter status={status} onStatusChange={changeStatus} />
      </div>
      <DataTable
        columns={columns}
        data={toolboxes}
        keyExtractor={(toolbox) => toolbox.id}
        loading={isLoading}
        emptyMessage={
          status === "active" ? "No toolboxes yet." : "Trash is empty."
        }
      />
      <PaginationFooter page={page} data={data} onPageChange={setPage} />
      <ToolboxDialog
        open={dialogOpen}
        editing={editing}
        form={form}
        error={error}
        pending={create.isPending || update.isPending || setTools.isPending}
        onChange={(update) => setForm((current) => ({ ...current, ...update }))}
        onSave={save}
        onClose={closeDialog}
      />
      <DeleteDialog {...dialogProps} />
    </>
  );
}

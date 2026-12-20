"use client";

import { Button } from "@workspace/ui/components/button";
import { Plus } from "lucide-react";
import { useState } from "react";

import {
  useAgentTemplates,
  useCreateAgentTemplate,
  useDeleteAgentTemplate,
  usePermanentlyDeleteAgentTemplate,
  useRestoreAgentTemplate,
  useUpdateAgentTemplate,
} from "@/api/agent-templates/query";
import type {
  AgentInstructionTemplate,
  AgentTemplateInput,
} from "@/api/agent-templates/types";
import { getAgentTemplateColumns } from "@/components/agent-templates/agent-template-columns";
import {
  AgentTemplateDialog,
  agentTemplateFormFromTemplate,
  emptyAgentTemplateForm,
  type AgentTemplateFormState,
} from "@/components/agent-templates/agent-template-dialog";
import { DataTable } from "@/components/data-table";
import { DeleteDialog } from "@/components/documents/delete-dialog";
import { PaginationFooter } from "@/components/molecules/pagination-footer";
import { StatusFilter } from "@/components/molecules/status-filter";
import { useListFilters } from "@/hooks/use-list-filters";
import { useTrashActions } from "@/hooks/use-trash-actions";

const PAGE_SIZE = 10;

export function AgentTemplatesSection() {
  const { page, setPage, status, changeStatus } = useListFilters();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AgentInstructionTemplate | null>(null);
  const [form, setForm] = useState<AgentTemplateFormState>(
    emptyAgentTemplateForm,
  );
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useAgentTemplates(page, PAGE_SIZE, status);
  const create = useCreateAgentTemplate();
  const update = useUpdateAgentTemplate();
  const remove = useDeleteAgentTemplate();
  const restore = useRestoreAgentTemplate();
  const permanent = usePermanentlyDeleteAgentTemplate();
  const { actions, dialogProps } = useTrashActions({
    label: "template",
    remove,
    permanent,
    restore,
  });

  const templates = data?.templates ?? [];

  const openCreate = () => {
    setError(null);
    setForm(emptyAgentTemplateForm);
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (template: AgentInstructionTemplate) => {
    setError(null);
    setForm(agentTemplateFormFromTemplate(template));
    setEditing(template);
    setDialogOpen(true);
  };
  const closeDialog = () => {
    if (!create.isPending && !update.isPending) setDialogOpen(false);
  };
  const save = async () => {
    const input: AgentTemplateInput = {
      name: form.name.trim(),
      description: form.description.trim(),
      body: form.body.trim(),
    };
    if (!input.name || !input.body) {
      setError("Name and instructions are required.");
      return;
    }
    try {
      if (editing) await update.mutateAsync({ id: editing.id, input });
      else await create.mutateAsync(input);
      setDialogOpen(false);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to save template.",
      );
    }
  };

  const columns = getAgentTemplateColumns({
    status,
    onEdit: openEdit,
    actions,
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button onClick={openCreate} disabled={status === "deleted"}>
          <Plus data-icon="inline-start" /> New template
        </Button>
        <StatusFilter status={status} onStatusChange={changeStatus} />
      </div>
      <DataTable
        columns={columns}
        data={templates}
        keyExtractor={(template) => template.id}
        loading={isLoading}
        emptyMessage={
          status === "active"
            ? "No instruction templates yet."
            : "Trash is empty."
        }
      />
      <PaginationFooter page={page} data={data} onPageChange={setPage} />
      <AgentTemplateDialog
        open={dialogOpen}
        editing={editing}
        form={form}
        error={error}
        pending={create.isPending || update.isPending}
        onChange={(update) => setForm((current) => ({ ...current, ...update }))}
        onSave={save}
        onClose={closeDialog}
      />
      <DeleteDialog {...dialogProps} />
    </>
  );
}

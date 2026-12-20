"use client";

import { Button } from "@workspace/ui/components/button";
import { Plus } from "lucide-react";
import { useState } from "react";

import { useChatModels } from "@/api/chat/query";
import {
  useCreateExtractionTemplate,
  useDeleteExtractionTemplate,
  useExtractionTemplates,
  usePermanentlyDeleteExtractionTemplate,
  useRestoreExtractionTemplate,
  useUpdateExtractionTemplate,
} from "@/api/extraction-templates/query";
import type {
  ExtractionTemplate,
  TemplateInput,
  TemplateSuggestion,
} from "@/api/extraction-templates/types";
import { DataTable } from "@/components/data-table";
import { DeleteDialog } from "@/components/documents/delete-dialog";
import { getTemplateColumns } from "@/components/extraction-templates/template-columns";
import {
  emptyForm,
  TemplateDialog,
  toForm,
  type FormState,
} from "@/components/extraction-templates/template-dialog";
import { PaginationFooter } from "@/components/molecules/pagination-footer";
import { StatusFilter } from "@/components/molecules/status-filter";
import { useListFilters } from "@/hooks/use-list-filters";
import { useTrashActions } from "@/hooks/use-trash-actions";

const PAGE_SIZE = 10;

export function ExtractionTemplatesSection() {
  const { page, setPage, status, changeStatus } = useListFilters();
  const [editing, setEditing] = useState<ExtractionTemplate | null | undefined>(
    undefined,
  );
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const { data, isLoading } = useExtractionTemplates(page, PAGE_SIZE, status);
  const { data: modelsData, isLoading: modelsLoading } = useChatModels(
    data?.exposeUserModelChoice === true,
  );
  const create = useCreateExtractionTemplate();
  const update = useUpdateExtractionTemplate();
  const remove = useDeleteExtractionTemplate();
  const restore = useRestoreExtractionTemplate();
  const permanent = usePermanentlyDeleteExtractionTemplate();
  const { actions, dialogProps } = useTrashActions({
    label: "template",
    remove,
    permanent,
    restore,
  });
  const templates = data?.templates ?? [];
  const exposeModelChoice = data?.exposeUserModelChoice === true;

  const openCreate = () => {
    setError(null);
    setForm(emptyForm);
    setEditing(null);
  };
  const openEdit = (template: ExtractionTemplate) => {
    setError(null);
    setForm(toForm(template));
    setEditing(template);
  };
  const closeDialog = () => {
    if (!create.isPending && !update.isPending) setEditing(undefined);
  };
  const setField = (field: keyof FormState, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));
  const applySuggestion = (suggestion: TemplateSuggestion) => {
    setError(null);
    setForm((current) => ({
      ...current,
      name: suggestion.name,
      description: suggestion.description,
      instructions: suggestion.instructions,
      outputSchema: suggestion.outputSchema
        ? JSON.stringify(suggestion.outputSchema, null, 2)
        : "",
    }));
  };
  const save = async () => {
    let outputSchema: unknown = null;
    if (form.outputSchema.trim()) {
      try {
        outputSchema = JSON.parse(form.outputSchema);
      } catch {
        setError("Output schema must be valid JSON.");
        return;
      }
    }
    const input: TemplateInput = {
      name: form.name.trim(),
      description: form.description.trim(),
      instructions: form.instructions.trim(),
      outputSchema,
      defaultModel: form.defaultModel.trim(),
    };
    if (!input.name || !input.instructions) {
      setError("Name and instructions are required.");
      return;
    }
    try {
      if (editing) await update.mutateAsync({ id: editing.id, input });
      else await create.mutateAsync(input);
      setEditing(undefined);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to save template.",
      );
    }
  };

  const columns = getTemplateColumns({
    status,
    exposeModelChoice,
    onEdit: openEdit,
    actions,
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-end gap-2">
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
            ? "No extraction templates yet."
            : "Trash is empty."
        }
      />
      <PaginationFooter page={page} data={data} onPageChange={setPage} />
      <TemplateDialog
        template={editing}
        form={form}
        error={error}
        pending={create.isPending || update.isPending}
        models={modelsData?.models ?? []}
        modelsLoading={modelsLoading}
        exposeModelChoice={exposeModelChoice}
        onChange={setField}
        onGenerated={applySuggestion}
        onSave={save}
        onClose={closeDialog}
      />
      <DeleteDialog {...dialogProps} />
    </>
  );
}

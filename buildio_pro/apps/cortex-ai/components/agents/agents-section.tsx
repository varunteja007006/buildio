"use client";

import { Button } from "@workspace/ui/components/button";
import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useAgentTemplates } from "@/api/agent-templates/query";
import {
  useAgent,
  useAgents,
  useCreateAgent,
  useDeleteAgent,
  usePermanentlyDeleteAgent,
  useRestoreAgent,
  useSetAgentTools,
  useSetAgentTopics,
  useUpdateAgent,
} from "@/api/agents/query";
import type { Agent, AgentInput } from "@/api/agents/types";
import { getAgentColumns } from "@/components/agents/agent-columns";
import {
  AgentDialog,
  agentFormFromDetail,
  emptyAgentForm,
  type AgentFormState,
} from "@/components/agents/agent-dialog";
import { DataTable } from "@/components/data-table";
import { DeleteDialog } from "@/components/documents/delete-dialog";
import { PaginationFooter } from "@/components/molecules/pagination-footer";
import { StatusFilter } from "@/components/molecules/status-filter";
import { useListFilters } from "@/hooks/use-list-filters";
import { useTrashActions } from "@/hooks/use-trash-actions";
import { toolCatalog } from "@/lib/agents/tool-catalog";

const PAGE_SIZE = 10;

export function AgentsSection({
  onOpenAgent,
}: {
  onOpenAgent: (id: string) => void;
}) {
  const { page, setPage, status, changeStatus } = useListFilters();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AgentFormState>(emptyAgentForm);
  const [error, setError] = useState<string | null>(null);
  const [droppedNote, setDroppedNote] = useState<string | null>(null);

  const { data, isLoading } = useAgents(page, PAGE_SIZE, status);
  const { data: templatesData } = useAgentTemplates(1, 100);
  const { data: detail } = useAgent(editingId ?? "");
  const create = useCreateAgent();
  const update = useUpdateAgent();
  const setTopics = useSetAgentTopics();
  const setTools = useSetAgentTools();
  const saving = [create, update, setTopics, setTools].some(
    (mutation) => mutation.isPending,
  );
  const remove = useDeleteAgent();
  const restore = useRestoreAgent();
  const permanent = usePermanentlyDeleteAgent();
  const { actions, dialogProps } = useTrashActions({
    label: "agent",
    remove,
    permanent,
    restore,
  });

  const agents = data?.agents ?? [];
  const templates = (templatesData?.templates ?? []).map((template) => ({
    id: template.id,
    name: template.name,
    body: template.body,
  }));

  // Hydrate the edit form once the agent detail (topics/tools) loads.
  const hydratedRef = useRef("");
  useEffect(() => {
    if (!editingId || !dialogOpen || !detail) return;
    if (hydratedRef.current === editingId) return;
    hydratedRef.current = editingId;
    setForm(agentFormFromDetail(detail));
  }, [detail, editingId, dialogOpen]);

  const openCreate = () => {
    setError(null);
    setDroppedNote(null);
    setForm(emptyAgentForm);
    setEditingId(null);
    hydratedRef.current = "";
    setDialogOpen(true);
  };

  const openEdit = (agent: Agent) => {
    setError(null);
    setDroppedNote(null);
    setForm(emptyAgentForm);
    setEditingId(agent.id);
    hydratedRef.current = "";
    setDialogOpen(true);
  };

  const closeDialog = () => {
    if (saving) return;
    setDialogOpen(false);
    setEditingId(null);
  };

  const save = async () => {
    const input: AgentInput = {
      name: form.name.trim(),
      description: form.description.trim(),
      instructions: form.instructions.trim(),
    };
    if (!input.name) {
      setError("Name is required.");
      return;
    }
    try {
      const result = editingId
        ? await update.mutateAsync({ id: editingId, input })
        : await create.mutateAsync(input);
      const agentId = editingId ?? result.agent.id;
      await setTopics.mutateAsync({ id: agentId, topicIds: form.topicIds });
      if (toolCatalog.length > 0) {
        await setTools.mutateAsync({
          id: agentId,
          input: { toolKeys: form.toolKeys, toolboxIds: form.toolboxIds },
        });
      }
      setDialogOpen(false);
      setEditingId(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to save agent.",
      );
    }
  };

  const columns = getAgentColumns({
    status,
    onOpen: (agent) => onOpenAgent(agent.id),
    onEdit: openEdit,
    actions,
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button onClick={openCreate} disabled={status === "deleted"}>
          <Plus data-icon="inline-start" /> New agent
        </Button>
        <StatusFilter status={status} onStatusChange={changeStatus} />
      </div>
      <DataTable
        columns={columns}
        data={agents}
        keyExtractor={(agent) => agent.id}
        loading={isLoading}
        emptyMessage={
          status === "active" ? "No agents yet." : "Trash is empty."
        }
      />
      <PaginationFooter page={page} data={data} onPageChange={setPage} />
      <AgentDialog
        open={dialogOpen}
        editingName={editingId ? (detail?.agent.name ?? null) : null}
        templates={templates}
        form={form}
        error={error}
        pending={saving}
        onChange={(update) => setForm((current) => ({ ...current, ...update }))}
        onApplyTemplate={(templateId) => {
          const template = templates.find((entry) => entry.id === templateId);
          if (template)
            setForm((current) => ({ ...current, instructions: template.body }));
        }}
        onToolsDropped={(dropped) => setDroppedNote(dropped.join(", "))}
        onSave={save}
        onClose={closeDialog}
      />
      {droppedNote ? (
        <p className="text-xs text-muted-foreground">
          Removed from individual selection (included in toolbox): {droppedNote}
        </p>
      ) : null}
      <DeleteDialog {...dialogProps} />
    </>
  );
}

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";

import type { Agent } from "@/api/agents/types";
import type { Column } from "@/components/data-table";
import { nameColumn, updatedColumn } from "@/components/molecules/list-columns";
import { TrashButtons } from "@/components/molecules/trash-buttons";
import type { ListStatus } from "@/hooks/use-list-filters";
import type { TrashActions } from "@/hooks/use-trash-actions";

type ColumnActions = {
  status: ListStatus;
  onOpen: (agent: Agent) => void;
  onEdit: (agent: Agent) => void;
  actions: TrashActions;
};

const STATUS_LABELS: Record<Agent["status"], string> = {
  draft: "Draft",
  deployed: "Deployed",
  undeployed: "Undeployed",
};

export function getAgentColumns({
  status,
  onOpen,
  onEdit,
  actions,
}: ColumnActions): Column<Agent>[] {
  return [
    nameColumn,
    {
      header: "Status",
      accessor: (agent) => (
        <Badge
          variant={
            agent.status === "deployed"
              ? "default"
              : agent.status === "draft"
                ? "secondary"
                : "outline"
          }
        >
          {STATUS_LABELS[agent.status]}
        </Badge>
      ),
      headClassName: "hidden md:table-cell",
      cellClassName: "hidden md:table-cell",
    },
    updatedColumn,
    {
      header: "",
      accessor: (agent) => (
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpen(agent)}>
            Open
          </Button>
          {status === "active" && (
            <Button variant="ghost" size="sm" onClick={() => onEdit(agent)}>
              Edit
            </Button>
          )}
          <TrashButtons item={agent} status={status} actions={actions} />
        </div>
      ),
      cellClassName: "text-right",
    },
  ];
}

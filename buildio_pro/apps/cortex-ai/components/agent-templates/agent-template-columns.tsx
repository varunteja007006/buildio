import type { AgentInstructionTemplate } from "@/api/agent-templates/types";
import type { Column } from "@/components/data-table";
import {
  editActionsColumn,
  type EditActions,
  nameColumn,
} from "@/components/molecules/list-columns";

export function getAgentTemplateColumns(
  options: EditActions<AgentInstructionTemplate>,
): Column<AgentInstructionTemplate>[] {
  return [
    nameColumn,
    {
      header: "Preview",
      accessor: (template) => (
        <span className="line-clamp-2 max-w-md text-xs text-muted-foreground">
          {template.body}
        </span>
      ),
      headClassName: "hidden md:table-cell",
      cellClassName: "hidden md:table-cell",
    },
    editActionsColumn(options),
  ];
}

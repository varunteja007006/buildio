import { Badge } from "@workspace/ui/components/badge";

import type { Toolbox } from "@/api/toolboxes/types";
import type { Column } from "@/components/data-table";
import {
  editActionsColumn,
  type EditActions,
  nameColumn,
} from "@/components/molecules/list-columns";

export function getToolboxColumns(
  options: EditActions<Toolbox>,
): Column<Toolbox>[] {
  return [
    nameColumn,
    {
      header: "Tools",
      accessor: (toolbox) => (
        <div className="flex flex-wrap gap-1">
          {(toolbox.toolKeys ?? []).map((key) => (
            <Badge key={key} variant="secondary">
              {key}
            </Badge>
          ))}
          {(toolbox.toolKeys ?? []).length === 0 ? (
            <span className="text-muted-foreground">Empty</span>
          ) : null}
        </div>
      ),
    },
    editActionsColumn(options),
  ];
}

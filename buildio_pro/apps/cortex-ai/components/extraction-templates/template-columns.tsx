import { Badge } from "@workspace/ui/components/badge";

import type { ExtractionTemplate } from "@/api/extraction-templates/types";
import type { Column } from "@/components/data-table";
import {
  editActionsColumn,
  type EditActions,
  nameColumn,
  updatedColumn,
} from "@/components/molecules/list-columns";

export function getTemplateColumns(
  options: EditActions<ExtractionTemplate> & { exposeModelChoice: boolean },
): Column<ExtractionTemplate>[] {
  return [
    nameColumn,
    ...(options.exposeModelChoice
      ? [
          {
            header: "Model",
            accessor: (template: ExtractionTemplate) =>
              template.defaultModel ? (
                <Badge variant="secondary">{template.defaultModel}</Badge>
              ) : (
                <span className="text-muted-foreground">Default</span>
              ),
            headClassName: "hidden md:table-cell",
            cellClassName: "hidden md:table-cell",
          },
        ]
      : []),
    updatedColumn,
    editActionsColumn(options, "destructive"),
  ];
}

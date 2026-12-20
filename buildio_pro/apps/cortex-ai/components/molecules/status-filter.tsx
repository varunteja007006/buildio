import { Button } from "@workspace/ui/components/button";

import type { ListStatus } from "@/hooks/use-list-filters";

type StatusFilterProps = {
  status: ListStatus;
  onStatusChange: (status: ListStatus) => void;
};

export function StatusFilter({ status, onStatusChange }: StatusFilterProps) {
  return (
    <div className="flex gap-2">
      {(["active", "deleted"] as const).map((value) => (
        <Button
          key={value}
          variant={status === value ? "secondary" : "ghost"}
          aria-pressed={status === value}
          size="sm"
          onClick={() => onStatusChange(value)}
        >
          {value === "active" ? "Active" : "Deleted"}
        </Button>
      ))}
    </div>
  );
}

"use client";

import { Button } from "@workspace/ui/components/button";
import { Plus } from "lucide-react";

import type { Connection, ConnectionPage } from "@/api/connections/types";
import type { Column } from "@/components/data-table";
import { DataTable } from "@/components/data-table";
import { PaginationFooter } from "@/components/molecules/pagination-footer";
import { StatusFilter } from "@/components/molecules/status-filter";

type ConnectionListProps = {
  data: ConnectionPage | undefined;
  connections: Connection[];
  columns: Column<Connection>[];
  isLoading: boolean;
  page: number;
  status: "active" | "deleted";
  onStatusChange: (status: "active" | "deleted") => void;
  onPageChange: (page: number) => void;
  onNew: () => void;
  onRowClick: (connection: Connection) => void;
};

export function ConnectionList({
  data,
  connections,
  columns,
  isLoading,
  page,
  status,
  onStatusChange,
  onPageChange,
  onNew,
  onRowClick,
}: ConnectionListProps) {
  return (
    <div className="flex w-full flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Database connections</h1>
          <p className="text-sm text-muted-foreground">
            Connect external databases for your agents to query.
          </p>
        </div>
        <Button onClick={onNew} disabled={status === "deleted"}>
          <Plus data-icon="inline-start" /> New connection
        </Button>
      </div>
      <StatusFilter status={status} onStatusChange={onStatusChange} />
      <DataTable
        columns={columns}
        data={connections}
        keyExtractor={(connection) => connection.id}
        loading={isLoading}
        onRowClick={onRowClick}
        emptyMessage={
          status === "active"
            ? "No database connections yet."
            : "Trash is empty."
        }
      />
      <PaginationFooter page={page} data={data} onPageChange={onPageChange} />
    </div>
  );
}

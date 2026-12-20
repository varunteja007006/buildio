import { useState } from "react";

export type ListStatus = "active" | "deleted";

export function useListFilters() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<ListStatus>("active");

  function changeStatus(next: ListStatus) {
    setStatus(next);
    setPage(1);
  }

  return { page, setPage, status, changeStatus };
}

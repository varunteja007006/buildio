import { parseAsInteger, useQueryState } from "nuqs";

export function useTablePagination() {
  const [limit] = useQueryState("perPage", parseAsInteger.withDefault(10));
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1));

  return { limit, page, setPage };
}

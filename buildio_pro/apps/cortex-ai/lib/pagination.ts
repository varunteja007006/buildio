const MAX_PAGE_SIZE = 100;

export function readPagination(params: URLSearchParams, defaultPageSize = 20) {
  const size = Math.floor(Number(params.get("pageSize")));
  const pageSize =
    Number.isFinite(size) && size > 0
      ? Math.min(size, MAX_PAGE_SIZE)
      : defaultPageSize;

  const requestedPage = Math.floor(Number(params.get("page")));
  const page =
    requestedPage > 0 && Number.isSafeInteger((requestedPage - 1) * pageSize)
      ? requestedPage
      : 1;

  return { page, pageSize, offset: (page - 1) * pageSize };
}

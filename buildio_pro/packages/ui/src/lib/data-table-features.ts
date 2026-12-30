import {
  createFacetedMinMaxValues,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFns,
  sortFns,
  stockFeatures,
  tableFeatures,
} from "@tanstack/react-table";

/**
 * Canonical TanStack Table v9 feature set shared by every table in the
 * workspace. `stockFeatures` mirrors Table v8's bundled feature list; the row
 * model factories below restore the v8 options the shared data-table suite
 * wires up in `useDataTable`. Tables may reuse this object as-is.
 */
export const dataTableFeatures = tableFeatures({
  ...stockFeatures,
  filterFns,
  sortFns,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  facetedMinMaxValues: createFacetedMinMaxValues(),
});

export type DataTableFeatures = typeof dataTableFeatures;

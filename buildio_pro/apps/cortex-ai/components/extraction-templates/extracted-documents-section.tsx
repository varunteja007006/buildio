"use client";

import { parseAsString, useQueryState } from "nuqs";
import { useState } from "react";

import { useExtractedDocuments } from "@/api/extractions/query";
import { DataTable } from "@/components/data-table";
import { ExtractionReviewDialog } from "@/components/documents/extraction-review-dialog";
import { getExtractedDocumentColumns } from "@/components/extraction-templates/extracted-document-columns";
import { PaginationFooter } from "@/components/molecules/pagination-footer";

const PAGE_SIZE = 10;

export function ExtractedDocumentsSection() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useExtractedDocuments(page, PAGE_SIZE);
  const rows = data?.extractions ?? [];
  const [extractionParam, setExtractionParam] = useQueryState(
    "extraction",
    parseAsString,
  );

  return (
    <>
      <DataTable
        columns={getExtractedDocumentColumns()}
        data={rows}
        keyExtractor={(row) => row.id}
        loading={isLoading}
        emptyMessage="No extracted documents yet. Run a template from the Documents page."
        onRowClick={(row) => void setExtractionParam(row.id)}
      />
      <PaginationFooter page={page} data={data} onPageChange={setPage} />
      {extractionParam && (
        <ExtractionReviewDialog
          extractionId={extractionParam}
          open
          onOpenChange={(next) => {
            if (!next) void setExtractionParam(null);
          }}
        />
      )}
    </>
  );
}

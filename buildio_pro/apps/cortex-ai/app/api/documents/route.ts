import { and, asc, count, desc, eq, ilike, isNotNull, isNull, or } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { documents } from "@/lib/db/schema/documents";
import { readPagination } from "@/lib/pagination";
import { getCurrentUser } from "@/lib/session";
import { getActiveWorkspace } from "@/lib/workspaces";

const DEFAULT_PAGE_SIZE = 10;

const SORTABLE_COLUMNS = {
  filename: documents.filename,
  filepath: documents.filepath,
  fileHash: documents.fileHash,
  ingested: documents.ingested,
  createdAt: documents.createdAt,
  updatedAt: documents.updatedAt,
} as const;

type SortColumn = keyof typeof SORTABLE_COLUMNS;

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 },
      );
    }

    const workspace = await getActiveWorkspace(user.id);
    if (!workspace) {
      return NextResponse.json({
        documents: [],
        total: 0,
        page: 1,
        pageSize: DEFAULT_PAGE_SIZE,
        pageCount: 1,
        trashed: false,
      });
    }

    const searchParams = request.nextUrl.searchParams;

    // Pagination
    const { page, pageSize, offset } = readPagination(
      searchParams,
      DEFAULT_PAGE_SIZE,
    );

    // Sorting
    const sort = searchParams.get("sort") ?? "createdAt";
    const sortDir = searchParams.get("sortDir") ?? "desc";
    const sortableColumn =
      sort in SORTABLE_COLUMNS
        ? SORTABLE_COLUMNS[sort as SortColumn]
        : documents.createdAt;
    const order =
      sortDir === "asc" ? asc(sortableColumn) : desc(sortableColumn);

    // Filters
    const status = searchParams.get("status");
    const trashed = status === "deleted";
    const conditions: SQL[] = [
      eq(documents.workspaceId, workspace.id),
      trashed ? isNotNull(documents.deletedAt) : isNull(documents.deletedAt),
    ];

    const search = searchParams.get("search")?.trim();
    if (search) {
      const pattern = `%${search}%`;
      const searchCondition = or(
        ilike(documents.filename, pattern),
        ilike(documents.filepath, pattern),
        ilike(documents.fileHash, pattern),
      );
      if (searchCondition) conditions.push(searchCondition);
    }

    if (!trashed) {
      if (status === "ingested") {
        conditions.push(eq(documents.ingested, true));
      } else if (status === "pending") {
        conditions.push(eq(documents.ingested, false));
      }
    }

    const folderId = searchParams.get("folderId");
    if (folderId) {
      conditions.push(eq(documents.folderId, folderId));
    }
    const topicId = searchParams.get("topicId");
    if (topicId) {
      conditions.push(eq(documents.topicId, topicId));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    // Count for total + page count
    const [{ total }] = await db
      .select({ total: count() })
      .from(documents)
      .where(where);

    // Fetch the requested page
    const pageDocuments = await db
      .select()
      .from(documents)
      .where(where)
      .orderBy(order)
      .limit(pageSize)
      .offset(offset);

    const pageCount = Math.max(1, Math.ceil(total / pageSize));

    return NextResponse.json({
      documents: pageDocuments,
      total,
      page,
      pageSize,
      pageCount,
      trashed,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 },
    );
  }
}

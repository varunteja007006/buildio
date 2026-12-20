import { and, eq, isNotNull } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { extractionTemplates } from "@/lib/db/schema/extraction-templates";
import { requireActiveWorkspace } from "@/lib/require-active-workspace";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  try {
    const { workspace, response } = await requireActiveWorkspace();
    if (response) return response;
    const { id } = await params;
    const [template] = await db
      .update(extractionTemplates)
      .set({ deletedAt: null })
      .where(
        and(
          eq(extractionTemplates.id, id),
          eq(extractionTemplates.workspaceId, workspace.id),
          isNotNull(extractionTemplates.deletedAt),
        ),
      )
      .returning();
    if (!template)
      return NextResponse.json(
        { error: "Deleted template not found" },
        { status: 404 },
      );
    return NextResponse.json({ template });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { and, eq, isNotNull } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { toolboxes } from "@/lib/db/schema/toolboxes";
import { requireActiveWorkspace } from "@/lib/require-active-workspace";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: NextRequest, { params }: Params) {
  try {
    const { workspace, response } = await requireActiveWorkspace();
    if (response) return response;
    const { id } = await params;
    const [toolbox] = await db
      .update(toolboxes)
      .set({ deletedAt: null })
      .where(
        and(
          eq(toolboxes.id, id),
          eq(toolboxes.workspaceId, workspace.id),
          isNotNull(toolboxes.deletedAt),
        ),
      )
      .returning();
    if (!toolbox)
      return NextResponse.json(
        { error: "Deleted toolbox not found" },
        { status: 404 },
      );
    return NextResponse.json({ toolbox });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

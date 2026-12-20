import { and, eq, isNotNull } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { connections } from "@/lib/db/schema/connections";
import { requireActiveWorkspace } from "@/lib/require-active-workspace";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  try {
    const { workspace, response } = await requireActiveWorkspace();
    if (response) return response;
    const { id } = await params;
    const [row] = await db
      .update(connections)
      .set({ deletedAt: null })
      .where(
        and(
          eq(connections.id, id),
          eq(connections.workspaceId, workspace.id),
          isNotNull(connections.deletedAt),
        ),
      )
      .returning();
    if (!row)
      return NextResponse.json(
        { error: "Deleted connection not found" },
        { status: 404 },
      );
    return NextResponse.json({ connection: { id: row.id } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

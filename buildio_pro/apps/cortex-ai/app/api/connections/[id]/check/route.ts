import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";

import { decryptSecret } from "@/lib/connectors/crypto";
import { probeConnection } from "@/lib/connectors/probe";
import { DEFAULT_PORTS, type ConnectionType } from "@/lib/connectors/validation";
import { toConnectionView } from "@/lib/connectors/view";
import { db } from "@/lib/db";
import { connections } from "@/lib/db/schema/connections";
import { requireActiveWorkspace } from "@/lib/require-active-workspace";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  try {
    const { workspace, response } = await requireActiveWorkspace();
    if (response) return response;
    const { id } = await params;
    const [existing] = await db
      .select()
      .from(connections)
      .where(
        and(
          eq(connections.id, id),
          eq(connections.workspaceId, workspace.id),
          isNull(connections.deletedAt),
        ),
      )
      .limit(1);
    if (!existing || existing.type === "sqlite" || existing.type === "mysql")
      return NextResponse.json(
        { error: "Connection not found" },
        { status: 404 },
      );

    const probe = await probeConnection({
      type: existing.type as ConnectionType,
      host: existing.host ?? "",
      port: existing.port ?? DEFAULT_PORTS[existing.type as ConnectionType],
      database: existing.database ?? "",
      username: existing.username ?? "",
      password: existing.passwordEncrypted
        ? decryptSecret(existing.passwordEncrypted)
        : "",
    });

    const [row] = await db
      .update(connections)
      .set({
        status: probe.ok ? "connected" : "failed",
        lastCheckedAt: new Date(),
        lastError: probe.ok ? null : (probe.error ?? "Connection failed"),
      })
      .where(eq(connections.id, existing.id))
      .returning();

    return NextResponse.json({
      connection: toConnectionView(row),
      probe,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

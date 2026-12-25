import { NextResponse } from "next/server";

import { db } from "@/lib/database";

export const runtime = "nodejs";

export async function GET() {
  try {
    const row = db.prepare("SELECT 1 AS ok").get() as
      | { ok?: unknown }
      | undefined;
    if (row?.ok !== 1) {
      throw new Error("SQLite returned an unexpected result.");
    }
    return NextResponse.json({
      status: "ok",
      app: "e2e-pms",
      timestamp: new Date().toISOString(),
      checks: {
        server: "ok",
        database: "ok",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        app: "e2e-pms",
        timestamp: new Date().toISOString(),
        checks: {
          server: "ok",
          database: `error: ${
            error instanceof Error ? error.message : "unknown failure"
          }`,
        },
      },
      { status: 503 },
    );
  }
}
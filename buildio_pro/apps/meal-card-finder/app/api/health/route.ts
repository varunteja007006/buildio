import { NextResponse } from "next/server";

import { endpoints } from "@/api/endpoints";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "meal-card-finder",
    timestamp: new Date().toISOString(),
    checks: {
      server: "ok",
      upstreamConfigured: Boolean(endpoints.directory.apiBase),
    },
  });
}
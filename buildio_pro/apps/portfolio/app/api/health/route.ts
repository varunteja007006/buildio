import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "portfolio",
    timestamp: new Date().toISOString(),
    checks: {
      server: "ok",
    },
  });
}
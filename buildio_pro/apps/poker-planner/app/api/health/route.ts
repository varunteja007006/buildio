import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "poker-planner",
    timestamp: new Date().toISOString(),
    checks: {
      server: "ok",
      convexConfigured: Boolean(process.env.NEXT_PUBLIC_CONVEX_URL),
    },
  });
}
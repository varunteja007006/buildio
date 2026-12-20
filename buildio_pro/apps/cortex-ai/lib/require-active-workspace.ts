import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/session";
import { getActiveWorkspace } from "@/lib/workspaces";

// Some routes include a success flag in every error response.
export async function requireActiveWorkspace(
  errorFormat: "plain" | "withSuccessFlag" = "plain",
) {
  function failure(error: string, status: number) {
    const body =
      errorFormat === "withSuccessFlag" ? { success: false, error } : { error };
    return {
      user: null,
      workspace: null,
      response: NextResponse.json(body, { status }),
    };
  }

  const user = await getCurrentUser();
  if (!user) return failure("Unauthorized", 401);

  const workspace = await getActiveWorkspace(user.id);
  if (!workspace) return failure("No active workspace", 400);

  return { user, workspace, response: null };
}

import { ConvexError } from "convex/values";

// Convex server errors arrive as multi-line noise around the real message:
// "[CONVEX M(fn)] [Request ID: ...] Server Error\nUncaught Error: <msg>\n at handler (...)".
// Extract just the human-readable message for toasts.
export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ConvexError && typeof error.data === "string") {
    return error.data;
  }
  if (!(error instanceof Error)) return fallback;
  if (
    /^(?:\[CONVEX [MQA]\([^\]\n]*\)\] )?(?:\[Request ID: [^\]\n]+\] )?Server Error(?:\n\s*Called by client)?$/.test(
      error.message,
    )
  ) {
    return fallback;
  }
  // Prefer the text after "Uncaught Error:" when present.
  const [, uncaught = error.message] = error.message.split("Uncaught Error:");
  const [firstLine = error.message] = (uncaught ?? error.message).split("\n");
  // Truncate Convex's location suffix (" at handler (...)", " Called by client").
  const cleaned = firstLine
    .replace(/ at handler .*/, "")
    .replace(/ Called by .*/, "")
    .trim();
  return cleaned || fallback;
}

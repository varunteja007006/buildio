/** Open the device share sheet, falling back to copying when unavailable or blocked. */
export async function shareLink(
  url: string,
  title?: string,
): Promise<"shared" | "copied" | "cancelled"> {
  const data = { url, ...(title ? { title } : {}) };
  try {
    if (
      typeof navigator.share === "function" &&
      (!navigator.canShare || navigator.canShare(data))
    ) {
      await navigator.share(data);
      return "shared";
    }
  } catch (error) {
    // Closing the share sheet is intentional; do not copy or show an error.
    if (error instanceof Error && error.name === "AbortError")
      return "cancelled";
  }
  await navigator.clipboard.writeText(url);
  return "copied";
}

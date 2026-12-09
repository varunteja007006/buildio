export function localInputValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function getDrawTimeError(value: string, now = Date.now()) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || localInputValue(date) !== value) {
    return "Choose a valid date and time in your time zone.";
  }
  if (date.getTime() <= now) return "Choose a date and time in the future.";
  return undefined;
}

export function getWishlistLinkError(value: string) {
  const link = value.trim();
  if (!link) return undefined;
  try {
    const url = new URL(link);
    if (/^https?:\/\/\S+$/.test(link) && /^https?:$/.test(url.protocol))
      return undefined;
  } catch {
    // Invalid links are displayed beside the field before submitting.
  }
  return "Enter a valid link starting with https:// or http://.";
}

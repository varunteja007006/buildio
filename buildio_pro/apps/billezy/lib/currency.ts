const EURO_REGIONS = new Set(
  "AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC ME MT NL PT SI SK SM VA XK".split(
    " ",
  ),
);

/** Suggest a supported currency, using the device timezone as a hint before locale. */
export function currencyForLocale(locale: string, timeZone?: string): string {
  if (timeZone === "Asia/Kolkata" || timeZone === "Asia/Calcutta") return "₹";

  try {
    const region = new Intl.Locale(locale).maximize().region ?? "";
    if (EURO_REGIONS.has(region)) return "€";
    if (["GB", "GG", "IM", "JE"].includes(region)) return "£";
    if (region === "IN") return "₹";
    if (region === "JP" || region === "CN") return "¥";
  } catch {
    // Invalid or unavailable locale information uses the existing default.
  }
  return "$";
}

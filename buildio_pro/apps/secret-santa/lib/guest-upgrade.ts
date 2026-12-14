import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";

export const guestUpgradePath = "/save-account";
const storageKey = "secret-santa:guest-upgrade";
const maxAge = 24 * 60 * 60 * 1000;

type GuestUpgradeIntent = {
  sourceId: Id<"santa_guests">;
  tokenDigest: string;
  returnTo: string;
  startedAt: number;
  hadGoogleSession: boolean;
};

function returnPath(path: string) {
  return path === "/" || /^\/rooms(?:\/[^/\\?#]+)?$/.test(path)
    ? path
    : "/rooms";
}

export async function digestGuestToken(token: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function startGuestUpgrade(
  sourceId: Id<"santa_guests">,
  guestToken: string,
  pathname: string,
  hadGoogleSession: boolean,
) {
  const intent: GuestUpgradeIntent = {
    sourceId,
    tokenDigest: await digestGuestToken(guestToken),
    returnTo: returnPath(pathname),
    startedAt: Date.now(),
    hadGoogleSession,
  };
  sessionStorage.setItem(storageKey, JSON.stringify(intent));
}

export function readGuestUpgrade() {
  try {
    const stored = sessionStorage.getItem(storageKey);
    if (!stored) return null;
    const intent = JSON.parse(stored) as Partial<GuestUpgradeIntent> | null;
    if (
      !intent ||
      typeof intent.sourceId !== "string" ||
      !/^[a-z0-9]{31,32}$/.test(intent.sourceId) ||
      typeof intent.tokenDigest !== "string" ||
      !/^[a-f0-9]{64}$/.test(intent.tokenDigest) ||
      typeof intent.returnTo !== "string" ||
      typeof intent.startedAt !== "number" ||
      typeof intent.hadGoogleSession !== "boolean" ||
      Date.now() - intent.startedAt > maxAge
    )
      return null;
    return {
      ...intent,
      returnTo: returnPath(intent.returnTo),
    } as GuestUpgradeIntent;
  } catch {
    return null;
  }
}

export function clearGuestUpgrade() {
  sessionStorage.removeItem(storageKey);
}

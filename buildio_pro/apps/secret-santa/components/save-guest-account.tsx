"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { Button } from "@workspace/ui/components/button";
import { useConvexAuth, useQuery } from "convex/react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { GoogleMark } from "@/components/profile-account-status";
import { useStoredGuest } from "@/hooks/use-stored-guest";
import { guestUpgradePath, startGuestUpgrade } from "@/lib/guest-upgrade";

export function SaveGuestAccount() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { user, userToken } = useUserStore();
  const guestToken = useStoredGuest();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const browserGuest = useQuery(
    api.santaAccountMerge.availableGuest,
    isAuthenticated && guestToken ? { guestToken } : "skip",
  );
  const sourceId = isAuthenticated
    ? browserGuest
    : user?.success && guestToken && guestToken === userToken
      ? (user.id as Id<"santa_guests">)
      : null;

  if (isLoading || !sourceId) return null;

  async function openUpgrade(id: Id<"santa_guests">) {
    setPending(true);
    try {
      await startGuestUpgrade(id, guestToken, pathname, isAuthenticated);
      router.push(guestUpgradePath);
    } catch {
      toast.error("Could not start account setup. Try again in this browser.");
      setPending(false);
    }
  }

  return (
    <section
      aria-label="Save guest profile with Google"
      className="grid gap-3 rounded-lg border p-3 sm:p-4"
    >
      <p className="text-sm leading-relaxed text-muted-foreground">
        {isAuthenticated
          ? "Add rooms and wishlists from this browser’s guest profile to your Google account."
          : "Save your rooms and wishlists with Google to access them on other devices."}
      </p>
      <Button
        type="button"
        className="h-auto min-h-11 w-full py-2.5 whitespace-normal"
        disabled={pending}
        aria-busy={pending}
        onClick={() => void openUpgrade(sourceId)}
      >
        <span
          aria-hidden="true"
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-white"
        >
          <GoogleMark />
        </span>
        {isAuthenticated
          ? "Add guest rooms to Google account"
          : "Save my account with Google"}
      </Button>
    </section>
  );
}

"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { Button } from "@workspace/ui/components/button";
import { useConvexAuth, useQuery } from "convex/react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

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
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => void openUpgrade(sourceId)}
    >
      Save my account with Google
    </Button>
  );
}

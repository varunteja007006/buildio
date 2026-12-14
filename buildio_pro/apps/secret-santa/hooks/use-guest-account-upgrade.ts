"use client";

import {
  useSignInWithGoogle,
  useOauth,
} from "@convex-dev/auth/methods/google/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { useStoredGuest } from "@/hooks/use-stored-guest";
import {
  clearGuestUpgrade,
  digestGuestToken,
  guestUpgradePath,
  readGuestUpgrade,
} from "@/lib/guest-upgrade";

const subscribe = () => () => {};

export function useGuestAccountUpgrade() {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const intent = useMemo(
    () => (mounted ? readGuestUpgrade() : null),
    [mounted],
  );
  const router = useRouter();
  const { user, handleSetUserToken } = useUserStore();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signOut } = useAuthActions();
  const { signIn } = useSignInWithGoogle(api.auth);
  const { flowError } = useOauth();
  const guestToken = useStoredGuest();
  const args =
    intent && isAuthenticated
      ? { sourceId: intent.sourceId, guestToken }
      : null;
  const preview = useQuery(api.santaAccountMerge.preview, args ?? "skip");
  const merge = useMutation(api.santaAccountMerge.merge);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (
      preview?.status !== "completed" ||
      !intent ||
      !user?.success ||
      user.id !== preview.destinationId
    )
      return;
    const { tokenDigest, returnTo } = intent;
    let disposed = false;
    async function finish() {
      const token = localStorage.getItem("userToken");
      const matches = token && (await digestGuestToken(token)) === tokenDigest;
      if (disposed) return;
      if (matches && localStorage.getItem("userToken") === token) {
        handleSetUserToken?.("");
        localStorage.removeItem("userToken");
      }
      clearGuestUpgrade();
      router.replace(returnTo);
    }
    void finish().catch(() => {
      if (!disposed)
        setError("Your account was saved. Reload this page to finish.");
    });
    return () => {
      disposed = true;
    };
  }, [handleSetUserToken, intent, preview, router, user]);

  async function connect() {
    if (!intent || !guestToken) return;
    setPending(true);
    setError(undefined);
    try {
      if (!readGuestUpgrade()) {
        setError("This request expired. Return to your rooms and start again.");
        setPending(false);
        return;
      }
      const result = await signIn({
        redirectTo: new URL(guestUpgradePath, window.location.origin).href,
      });
      if (result.status !== "error") return;
    } catch {
      // The guest credential is still available if Google sign-in fails to start.
    }
    setError("Google sign-in could not start. Please try again.");
    setPending(false);
  }

  async function confirm() {
    if (!args || preview?.status !== "ready") return;
    setPending(true);
    setError(undefined);
    try {
      if (!readGuestUpgrade()) {
        setError("This request expired. Return to your rooms and start again.");
        setPending(false);
        return;
      }
      const result = await merge({
        ...args,
        destinationId: preview.destinationId,
      });
      if (result.status === "completed") return;
      setError(
        "The merge could not complete. Review the current preview before trying again.",
      );
    } catch {
      setError(
        "Could not confirm the result. Check the preview and try again if needed.",
      );
    }
    setPending(false);
  }

  async function cancel(returnAsGuest: boolean) {
    setPending(true);
    setError(undefined);
    try {
      if (returnAsGuest && isAuthenticated) await signOut();
      clearGuestUpgrade();
      router.replace(intent?.returnTo ?? "/rooms");
    } catch {
      setError("Could not return to your rooms. Please try again.");
      setPending(false);
    }
  }

  return {
    preview,
    pending,
    error:
      error ??
      (!isAuthenticated && flowError
        ? flowError.error === "ACCESS_DENIED"
          ? "Google sign-in was cancelled."
          : "Google sign-in did not finish. Please try again."
        : undefined),
    loading: !mounted || isLoading,
    isAuthenticated,
    started: Boolean(intent),
    guestAvailable: Boolean(guestToken),
    hadGoogleSession: Boolean(intent?.hadGoogleSession),
    connect,
    confirm,
    cancel,
  };
}

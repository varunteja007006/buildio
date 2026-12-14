"use client";

import {
  useOauth,
  useSignInWithGoogle,
} from "@convex-dev/auth/methods/google/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { GoogleSignInButton } from "@workspace/ui/components/google-sign-in-button";
import { useConvexAuth } from "convex/react";
import { useState } from "react";

export function GoogleAccess({ hint }: { hint?: string }) {
  const { signIn } = useSignInWithGoogle(api.auth);
  const { signOut } = useAuthActions();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { flowError } = useOauth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function changeSession() {
    setPending(true);
    setError("");
    try {
      if (isAuthenticated) {
        await signOut();
      } else {
        const result = await signIn({ redirectTo: window.location.href });
        if (result.status === "error")
          setError("Could not start Google sign-in. Try again.");
      }
    } catch {
      setError(
        isAuthenticated
          ? "Could not sign out. Try again."
          : "Could not start Google sign-in. Try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-2 text-center">
      {isAuthenticated && (
        <p className="text-sm text-muted-foreground">Signed in with Google</p>
      )}
      {isAuthenticated ? (
        <Button
          type="button"
          variant="outline"
          disabled={pending || isLoading}
          onClick={changeSession}
        >
          {pending || isLoading ? "Please wait…" : "Sign out"}
        </Button>
      ) : (
        <GoogleSignInButton
          onClick={changeSession}
          pending={pending}
          disabled={isLoading}
        />
      )}
      {!isAuthenticated && hint && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      {(error || (!isAuthenticated && flowError)) && (
        <p role="alert" className="text-sm text-destructive">
          {error ||
            (flowError?.error === "ACCESS_DENIED"
              ? "Google sign-in was cancelled."
              : "Google sign-in could not finish. Please try again.")}
        </p>
      )}
    </div>
  );
}

"use client";

import {
  useOauth,
  useSignInWithGoogle,
} from "@convex-dev/auth/methods/google/react";
import { api } from "@workspace/floorly-convex-backend/convex/_generated/api";
import { GoogleSignInButton } from "@workspace/ui/components/google-sign-in-button";
import { useState } from "react";

export function GoogleSignIn() {
  const { signIn } = useSignInWithGoogle(api.auth);
  const { flowError } = useOauth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setPending(true);
    setError(null);
    try {
      const result = await signIn({ redirectTo: `${window.location.origin}/` });
      if (result.status === "error")
        setError(
          "Couldn't start Google sign-in. Check the office's Google setup and try again.",
        );
    } catch {
      setError("Couldn't start Google sign-in. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-3">
      <GoogleSignInButton
        label="Sign in with Google"
        size="lg"
        className="w-full"
        pending={pending}
        onClick={() => void start()}
      />
      {(error || flowError) && (
        <p role="alert" className="text-sm text-destructive">
          {error ??
            (flowError?.error === "ACCESS_DENIED"
              ? "Google sign-in was cancelled. You can try again."
              : "Google sign-in couldn't finish. Please try again.")}
        </p>
      )}
    </div>
  );
}

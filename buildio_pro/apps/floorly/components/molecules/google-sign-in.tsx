"use client";

import {
  useOauth,
  useSignInWithGoogle,
} from "@convex-dev/auth/methods/google/react";
import { api } from "@workspace/floorly-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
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
      <Button
        size="lg"
        className="w-full gap-3"
        disabled={pending}
        onClick={() => void start()}
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.89-1.74 2.98-4.3 2.98-7.36ZM12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.05.97-3.38.97-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22ZM6.41 13.93A6 6 0 0 1 6.1 12c0-.67.11-1.32.31-1.93V7.48H3.07A10 10 0 0 0 2 12c0 1.61.38 3.14 1.07 4.52l3.34-2.59ZM12 5.95c1.47 0 2.79.51 3.82 1.51l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.48l3.34 2.59C7.2 7.71 9.4 5.95 12 5.95Z" />
        </svg>
        {pending ? "Opening Google…" : "Continue with Google"}
      </Button>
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

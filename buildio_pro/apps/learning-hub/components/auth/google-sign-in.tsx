"use client";

import {
  useOauth,
  useSignInWithGoogle,
} from "@convex-dev/auth/methods/google/react";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { GoogleSignInButton } from "@workspace/ui/components/google-sign-in-button";
import { useState } from "react";

export function GoogleSignIn({
  label = "Sign in with Google",
  size = "sm",
  className,
}: {
  label?: string;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const { signIn } = useSignInWithGoogle(api.auth);
  const { flowError } = useOauth();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const start = async () => {
    setPending(true);
    setFailed(false);
    try {
      const result = await signIn();
      if (result.status === "error") {
        setPending(false);
        setFailed(true);
      }
    } catch {
      setPending(false);
      setFailed(true);
    }
  };

  return (
    <div className={className}>
      <GoogleSignInButton
        label={label}
        size={size}
        pending={pending}
        onClick={() => void start()}
      />
      {(failed || flowError) && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {flowError?.error === "ACCESS_DENIED"
            ? "Google sign-in was cancelled. You can try again."
            : "Google sign-in couldn't finish. Please try again."}
        </p>
      )}
    </div>
  );
}

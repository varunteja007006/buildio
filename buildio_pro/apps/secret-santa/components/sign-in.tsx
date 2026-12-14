"use client";

import {
  useSignInWithGoogle,
  useOauth,
} from "@convex-dev/auth/methods/google/react";
import { RoomSignInCard } from "@workspace/game-ui/components/room-sign-in-card";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { GoogleSignInButton } from "@workspace/ui/components/google-sign-in-button";
import { useConvexAuth } from "convex/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { EnvelopeIllustration } from "@/components/atoms/festive-art";

export function SignIn({
  className,
  returnTo = "/rooms",
}: Readonly<{ className?: string; returnTo?: string }>) {
  const { signIn } = useSignInWithGoogle(api.auth);
  const { flowError } = useOauth();
  const { isAuthenticated } = useConvexAuth();
  const { user, userToken } = useUserStore();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if ((isAuthenticated || userToken) && user?.success)
      router.replace(returnTo);
  }, [isAuthenticated, user, userToken, router, returnTo]);

  useEffect(() => {
    if (!flowError) return;
    switch (flowError.error) {
      case "ACCESS_DENIED":
        setError("Google sign-in was cancelled.");
        break;
      case "EXPIRED":
        setError("That sign-in link expired. Please try again.");
        break;
      case "INVALID_FLOW":
        setError("Sign-in could not be completed. Please try again.");
        break;
      case "OTHER_ERROR":
        setError("Google sign-in failed. Please try again.");
        break;
      default: {
        const exhaustive: never = flowError;
        setError(`Sign-in failed: ${exhaustive}`);
      }
    }
    setPending(false);
  }, [flowError]);

  const signInWithGoogle = async () => {
    setError(undefined);
    setPending(true);
    const result = await signIn();
    if (result.status === "error") {
      switch (result.userError.error) {
        case "OTHER_ERROR":
          setError("Google sign-in failed. Please try again.");
          break;
        default: {
          const exhaustive: never = result.userError.error;
          setError(`Sign-in failed: ${exhaustive}`);
        }
      }
      setPending(false);
    }
  };

  return (
    <RoomSignInCard
      className={className}
      illustration={<EnvelopeIllustration className="mx-auto mb-3 h-24 w-32" />}
      title="An invitation to a little magic"
      guestNote="Guest access stays in this browser. You can save your guest profile with Google later and access your rooms on any device."
      joinOnRegister={returnTo === "/rooms"}
      google={
        <>
          <GoogleSignInButton onClick={signInWithGoogle} pending={pending} />
          {error && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {error}
            </p>
          )}
        </>
      }
    />
  );
}

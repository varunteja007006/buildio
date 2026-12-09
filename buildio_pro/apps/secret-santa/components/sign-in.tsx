"use client";

import {
  useSignInWithGoogle,
  useOauth,
} from "@convex-dev/auth/methods/google/react";
import { UserRegistration } from "@workspace/game-ui/components/user-registration";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { useConvexAuth } from "convex/react";
import Image from "next/image";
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
    <div className={className}>
      <div className="mb-7 text-center">
        <EnvelopeIllustration className="mx-auto mb-3 h-24 w-32" />
        <h1 className="text-xs font-extrabold tracking-[0.18em] text-primary uppercase">
          An invitation to a little magic
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          A name is all you need to get started.
        </p>
      </div>
      <h2 className="mb-3 text-sm font-extrabold">Continue as guest</h2>
      <UserRegistration
        className="w-full"
        joinOnRegister={returnTo === "/rooms"}
      />
      <p className="mt-2 text-xs text-muted-foreground">
        Guest access stays in this browser. Google uses a separate profile you
        can access on any device.
      </p>
      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        <span>or</span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button
        className="mx-auto flex h-10 w-[180px] rounded-full p-0 hover:bg-transparent dark:hover:bg-transparent"
        variant="ghost"
        aria-label="Sign in with Google"
        aria-busy={pending}
        disabled={pending}
        onClick={signInWithGoogle}
      >
        {/* Unmodified artwork from Google's official sign-in asset bundle. */}
        <Image
          src="/google-sign-in-light.png"
          alt=""
          width={180}
          height={40}
          unoptimized
          className="dark:hidden"
        />
        <Image
          src="/google-sign-in-dark.png"
          alt=""
          width={180}
          height={40}
          unoptimized
          className="hidden dark:block"
        />
      </Button>
      {pending && (
        <p role="status" className="sr-only">
          Connecting to Google…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

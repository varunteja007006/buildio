"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { Button } from "@workspace/ui/components/button";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { useConvexAuth } from "convex/react";
import { LogOut } from "lucide-react";
import { useState } from "react";

import { GoogleSignIn } from "@/components/auth/google-sign-in";

/** Header control: Google sign-in prompt, pending skeleton, or sign-out. */
export function AuthControl() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const [pending, setPending] = useState(false);

  if (isLoading) {
    return <Skeleton className="size-8 rounded-md" aria-hidden="true" />;
  }

  if (!isAuthenticated) {
    return <GoogleSignIn label="Sign in" />;
  }

  const signOutUser = async () => {
    setPending(true);
    try {
      await signOut();
    } finally {
      setPending(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => void signOutUser()}
      disabled={pending}
      aria-label="Sign out"
    >
      <LogOut aria-hidden="true" />
      <span className="hidden sm:inline">{pending ? "Signing out…" : "Sign out"}</span>
    </Button>
  );
}

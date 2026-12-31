"use client";

import { api } from "@workspace/book-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { GoogleSignInButton } from "@workspace/ui/components/google-sign-in-button";
import { useConvexAuth, useQuery } from "convex/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { authClient } from "@/lib/auth-client";

export function LibraryAccess({ children }: { children?: ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const enabled = useQuery(api.auth.googleEnabled);
  const user = useQuery(api.auth.getCurrentUser, isAuthenticated ? {} : "skip");
  const path = usePathname();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("error")) {
      setError("Google sign-in did not finish. Please try again.");
    }
  }, []);

  async function signIn() {
    setPending(true);
    setError("");
    try {
      if (isAuthenticated) await authClient.signOut();
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: path === "/" ? "/home" : path,
        errorCallbackURL: "/?error=google",
      });
      if (result.error)
        setError("Could not start Google sign-in. Please try again.");
    } catch {
      setError("Could not reach Google sign-in. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (enabled === false)
    return (
      <p role="status" className="p-4 text-center">
        Google sign-in needs to be configured before this library can open.
      </p>
    );
  if (
    enabled === undefined ||
    isLoading ||
    (isAuthenticated && user === undefined)
  ) {
    return (
      <p role="status" className="p-4 text-center">
        Checking your session…
      </p>
    );
  }
  if (isAuthenticated && user) {
    return (
      children ?? (
        <Button
          size="lg"
          nativeButton={false}
          render={<Link href="/home">Open my library</Link>}
        />
      )
    );
  }

  return (
    <div className="grid justify-items-center gap-3 text-center">
      {children && (
        <>
          <h1 className="text-2xl font-bold">Sign in to Book</h1>
          <p className="text-muted-foreground">
            This library is shared with other signed-in readers.
          </p>
        </>
      )}
      <GoogleSignInButton
        size="lg"
        pending={pending}
        onClick={() => void signIn()}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

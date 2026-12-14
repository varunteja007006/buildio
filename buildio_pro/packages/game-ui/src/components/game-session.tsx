"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { useConvexAuth, useMutation } from "convex/react";
import { useEffect, useState, type ReactNode } from "react";

import { useRoomConfig } from "../lib/room-config";
import { UserStoreProvider } from "../lib/store/user.store";
import { GoogleAccess } from "./google-access";

export function GameSession({ children }: { children: ReactNode }) {
  const { app } = useRoomConfig();
  const { isLoading, isAuthenticated } = useConvexAuth();
  if (isAuthenticated && app !== "santa") {
    return <GoogleProfile app={app}>{children}</GoogleProfile>;
  }
  return (
    <UserStoreProvider authenticatedToken={isLoading ? "" : undefined}>
      {children}
    </UserStoreProvider>
  );
}

function GoogleProfile({
  app,
  children,
}: {
  app: "poker" | "scribble";
  children: ReactNode;
}) {
  const ensure = useMutation(api.user.ensureGoogleProfile);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );

  useEffect(() => {
    if (status !== "loading") return;
    let active = true;
    void ensure({ app }).then(
      () => {
        if (active) setStatus("ready");
      },
      () => {
        if (active) setStatus("failed");
      },
    );
    return () => {
      active = false;
    };
  }, [app, ensure, status]);

  if (status === "failed") {
    return (
      <div className="mx-auto grid max-w-sm gap-3 p-6 text-center">
        <p role="alert">Could not load your game profile.</p>
        <Button onClick={() => setStatus("loading")}>Try again</Button>
        <GoogleAccess />
      </div>
    );
  }
  if (status === "loading")
    return (
      <p role="status" className="p-6 text-center">
        Loading your profile…
      </p>
    );
  return (
    <UserStoreProvider authenticatedToken="convex-auth">
      {children}
    </UserStoreProvider>
  );
}

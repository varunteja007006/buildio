"use client";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { ConvexReactClient } from "convex/react";
import React from "react";

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export function ConvexClientProvider({
  children,
  app,
}: Readonly<{ children: React.ReactNode; app: string }>) {
  return (
    <ConvexAuthProvider client={convex} api={api.auth} storageNamespace={app}>
      {children}
    </ConvexAuthProvider>
  );
}

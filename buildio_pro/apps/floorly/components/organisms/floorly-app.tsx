"use client";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { api } from "@workspace/floorly-convex-backend/convex/_generated/api";
import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import { ConvexReactClient, useConvexAuth } from "convex/react";
import { useState } from "react";

import { ConnectedOffice } from "./connected-office";
import { PreviewOffice } from "./preview-office";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

function AuthenticatedApp() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  if (isLoading)
    return (
      <p role="status" className="p-12 text-center">
        Opening your office…
      </p>
    );
  return isAuthenticated ? <ConnectedOffice /> : <PreviewOffice configured />;
}

export function FloorlyApp() {
  const [client] = useState(() =>
    convexUrl ? new ConvexReactClient(convexUrl) : null,
  );
  let content;
  if (client)
    content = (
      <ConvexAuthProvider
        client={client}
        api={api.auth}
        storageNamespace="floorly"
      >
        <AuthenticatedApp />
      </ConvexAuthProvider>
    );
  else content = <PreviewOffice />;
  return (
    <div className="floorly-app">
      {content}
      <MoreAppsFooter current="floorly" />
    </div>
  );
}

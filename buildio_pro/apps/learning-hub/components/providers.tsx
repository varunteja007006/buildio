"use client";

import { ConvexClientProvider } from "@workspace/game-ui/components/convex-provider";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import * as React from "react";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      enableColorScheme
    >
      <ConvexClientProvider app="learning-hub">{children}</ConvexClientProvider>
    </NextThemesProvider>
  );
}

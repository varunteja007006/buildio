"use client";

import { MoreAppsFooter } from "@workspace/ui/components/more-apps";
import { SnowfallBackground } from "@workspace/ui/components/snowfall";
import { cn } from "@workspace/ui/lib/utils";
import { useSelectedLayoutSegments } from "next/navigation";
import type { ReactNode } from "react";

import { Navbar } from "@/components/navbar";
import { snowfallOptions } from "@/lib/snowfall";

/**
 * Tone overrides for the navbar rendered on the solid purple strip. The shared
 * outline buttons, the profile chip and its avatar keep their "on cream"
 * palette there (bg-background chips vanish into / clash with bg-primary), so
 * restyle the cluster with primary-foreground alphas that adapt to both modes.
 * `!` wins over the shared variant utilities, including their dark: variants.
 */
const onPrimaryNavTone = [
  // Profile chip: inverse avatar + translucent hover/open pill.
  "[&_[data-slot=avatar-fallback]]:bg-primary-foreground!",
  "[&_[data-slot=avatar-fallback]]:text-primary!",
  "[&_[data-slot=dialog-trigger]]:border-primary-foreground/40!",
  "[&_[data-slot=dialog-trigger]]:hover:bg-primary-foreground/15!",
  "[&_[data-slot=dialog-trigger]]:hover:text-primary-foreground!",
  "[&_[data-slot=dialog-trigger]:focus-visible]:ring-primary-foreground/60!",
  "[&_[data-slot=dialog-trigger][data-popup-open]]:bg-primary-foreground/20!",
  // Ghost icon buttons (theme toggle, logout, snowfall off, appearance).
  "[&_[data-slot=button]]:bg-primary-foreground/10!",
  "[&_[data-slot=button]]:text-primary-foreground!",
  "[&_[data-slot=button]]:border-primary-foreground/30!",
  "[&_[data-slot=button]]:shadow-none!",
  "[&_[data-slot=button]:hover]:bg-primary-foreground/20!",
  "[&_[data-slot=button]:hover]:text-primary-foreground!",
  "[&_[data-slot=button]:focus-visible]:ring-primary-foreground/60!",
  // Snowfall "on" uses variant=secondary: solid inverse chip so the active
  // state stays readable and distinct from the ghost buttons.
  "[&_[data-slot=button][data-variant=secondary]]:bg-primary-foreground!",
  "[&_[data-slot=button][data-variant=secondary]]:text-primary!",
  "[&_[data-slot=button][data-variant=secondary]:hover]:bg-primary-foreground/80!",
].join(" ");

export function SiteShell({ children }: { children: ReactNode }) {
  const [section, room] = useSelectedLayoutSegments();
  const isRoom = section === "rooms" && Boolean(room);
  const isHome = !section;

  if (isRoom) {
    return (
      <main className="scribble-room min-h-dvh bg-zinc-100 dark:bg-[oklch(0.16_0.025_300)]">
        {children}
      </main>
    );
  }

  return (
    <>
      <main className="min-h-screen bg-secondary p-2 md:p-4">
        <section
          className={cn(
            "relative isolate min-h-[calc(100svh-3rem)] rounded-lg border border-border bg-background p-2 sm:min-h-[calc(100svh-5rem)] md:px-4 md:py-6",
            isHome && "overflow-hidden pt-0 md:pt-0",
          )}
        >
          <SnowfallBackground
            {...snowfallOptions}
            className="-z-10 rounded-[inherit]"
          />
          {isHome ? (
            <div
              className={cn(
                "-mx-2 bg-primary text-primary-foreground md:-mx-4 [&_[data-slot=profile-name]]:text-primary-foreground",
                onPrimaryNavTone,
              )}
            >
              <Navbar tone="on-primary" />
            </div>
          ) : (
            <Navbar />
          )}
          {children}
        </section>
      </main>
      <div className="bg-secondary px-2 pb-4 md:px-4 md:pb-8">
        <div className="rounded-lg border border-border bg-background py-5">
          <MoreAppsFooter current="scribble" />
        </div>
      </div>
    </>
  );
}

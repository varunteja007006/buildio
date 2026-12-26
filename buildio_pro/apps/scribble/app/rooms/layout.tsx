"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { useConvexAuth } from "convex/react";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";

import { Navbar } from "@/components/navbar";
import { RoomEntryStatus } from "@/components/room-entry-status";
import { SignIn } from "@/components/sign-in";

export default function RoomLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { user, userToken } = useUserStore();
  const pathname = usePathname();
  const isRoom = Boolean(useSelectedLayoutSegment());
  const signedIn = (isAuthenticated || Boolean(userToken)) && user?.success;

  if (isLoading || ((isAuthenticated || userToken) && user === undefined)) {
    return <RoomEntryStatus message="Loading your profile…" />;
  }
  if (!signedIn) {
    return (
      <div>
        {isRoom && <Navbar />}
        <div className="mx-auto w-full max-w-lg px-3 py-6 sm:px-6 sm:py-10">
          <SignIn
            returnTo={pathname}
            className="rounded-[1.5rem] border border-primary/20 bg-card px-5 py-7 shadow-lg shadow-primary/5 sm:px-8 sm:py-9"
          />
        </div>
      </div>
    );
  }
  return children;
}

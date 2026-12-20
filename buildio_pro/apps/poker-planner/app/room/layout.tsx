"use client";

import { GoogleAccess } from "@workspace/game-ui/components/google-access";
import { RoomSignInCard } from "@workspace/game-ui/components/room-sign-in-card";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { useConvexAuth } from "convex/react";
import Image from "next/image";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";

import { BoardFrame } from "@/components/organisms/poker-board/board-frame";

export default function RoomLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { roomCode } = useParams();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { user, userToken } = useUserStore();

  if (isLoading || (userToken && user === undefined)) {
    if (roomCode) return <BoardFrame />;
    return (
      <p
        role="status"
        className="min-h-[calc(100vh-10rem)] px-3 py-12 text-center text-muted-foreground"
      >
        Loading your profile…
      </p>
    );
  }

  if (isAuthenticated && !user?.success) {
    return (
      <p role="status" className="px-3 py-12 text-center text-muted-foreground">
        Your profile is unavailable. Sign out and try again.
      </p>
    );
  }

  if (!user?.success) {
    return (
      <div className="mx-auto w-full max-w-lg px-3 py-6 sm:px-6 sm:py-10">
        <RoomSignInCard
          className="poker-room-panel rounded-[1.5rem] border border-primary/20 px-5 py-7 shadow-lg shadow-primary/5 sm:px-8 sm:py-9"
          illustration={
            <Image
              src="/images/poker-hero.webp"
              alt=""
              width={980}
              height={750}
              sizes="144px"
              className="mx-auto mb-3 h-auto w-36"
            />
          }
          title="Join the planning table"
          guestNote="Guest access stays in this browser. Google uses a separate profile you can access on any device."
          google={<GoogleAccess />}
        />
      </div>
    );
  }

  return children;
}

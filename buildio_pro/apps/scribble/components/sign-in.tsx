"use client";

import { GoogleAccess } from "@workspace/game-ui/components/google-access";
import { RoomSignInCard } from "@workspace/game-ui/components/room-sign-in-card";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { SketchbookIllustration } from "@/components/atoms/sketch-art";

export function SignIn({
  className,
  returnTo = "/rooms",
}: Readonly<{ className?: string; returnTo?: string }>) {
  const { user, userToken } = useUserStore();
  const router = useRouter();

  useEffect(() => {
    if ((userToken || Boolean(user)) && user?.success) router.replace(returnTo);
  }, [user, userToken, router, returnTo]);

  return (
    <RoomSignInCard
      className={className}
      illustration={
        <SketchbookIllustration className="mx-auto mb-3 h-24 w-32" />
      }
      title="An invitation to doodle"
      guestNote="Guest access stays in this browser. You can save your guest profile with Google later and access your rooms on any device."
      joinOnRegister={returnTo === "/rooms"}
      google={<GoogleAccess />}
    />
  );
}

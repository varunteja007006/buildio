"use client";

import { ModeToggle } from "@workspace/game-ui/components/mode-toggle";
import { Navbar as SharedNavbar } from "@workspace/game-ui/components/navbar";
import { UserCard } from "@workspace/game-ui/components/user-card";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { AppearanceDialog } from "@workspace/ui/components/appearance-dialog";
import {
  SnowfallPreference,
  SnowfallShortcut,
} from "@workspace/ui/components/snowfall";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { GiftIllustration } from "@/components/atoms/festive-art";
import { ProfileAccountStatus } from "@/components/profile-account-status";
import { SaveGuestAccount } from "@/components/save-guest-account";
import { SignOut } from "@/components/sign-out";
import { guestUpgradePath } from "@/lib/guest-upgrade";
import { snowfallOptions } from "@/lib/snowfall";

import { MusicControl } from "./music-control";

export function Navbar() {
  const { user, userToken } = useUserStore();
  const upgrading = usePathname() === guestUpgradePath;
  const snowfallPreference = <SnowfallPreference {...snowfallOptions} />;

  return (
    <SharedNavbar
      className="santa-navbar -mx-2 -mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-t-2xl bg-[var(--santa-cranberry)] px-4 py-3 text-[var(--santa-ivory)] md:-mx-4 md:-mt-5 md:rounded-t-3xl md:px-8 [&>div]:min-h-11 [&>div]:w-full [&>div]:min-w-0 [&>div]:text-foreground md:[&>div]:w-auto"
      right={
        <>
          {userToken && user?.success ? (
            <div className="flex min-w-0 flex-wrap items-center gap-2 [&>button]:mr-0 [&>button]:bg-background">
              <UserCard
                key={upgrading ? "account-upgrade" : "profile"}
                appearance={snowfallPreference}
                avatarVariant="primary"
                profileContent={
                  <div className="grid gap-3">
                    <ProfileAccountStatus
                      isGoogle={userToken === "convex-auth"}
                    />
                    {!upgrading && <SaveGuestAccount />}
                  </div>
                }
              />
            </div>
          ) : (
            <AppearanceDialog>{snowfallPreference}</AppearanceDialog>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2.5">
            <MusicControl />
            <SnowfallShortcut {...snowfallOptions} />
            <ModeToggle />
            {!upgrading && <SignOut />}
          </div>
        </>
      }
      brand={
        <Link
          href="/"
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--santa-ivory)]"
        >
          <div className="flex items-center gap-2.5">
            <GiftIllustration className="size-9" />
            <span className="font-[family-name:var(--santa-display)] text-xl font-bold tracking-tight text-[var(--santa-ivory)] sm:text-2xl">
              Secret Santa
            </span>
          </div>
        </Link>
      }
    />
  );
}

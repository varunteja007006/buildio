"use client";

import { LogoutBtn } from "@workspace/game-ui/components/logout-btn";
import { ModeToggle } from "@workspace/game-ui/components/mode-toggle";
import { Navbar as SharedNavbar } from "@workspace/game-ui/components/navbar";
import { UserCard } from "@workspace/game-ui/components/user-card";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { Effect } from "@workspace/ui/components/animate-ui/primitives/effects/effect";
import { SplittingText } from "@workspace/ui/components/animate-ui/primitives/texts/splitting";
import { AppearanceDialog } from "@workspace/ui/components/appearance-dialog";
import {
  SnowfallPreference,
  SnowfallShortcut,
} from "@workspace/ui/components/snowfall";
import Link from "next/link";
import type { ReactNode } from "react";

import { snowfallOptions } from "@/lib/snowfall";

function BrandMark({ onPrimary = false }: { onPrimary?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-5 shrink-0 items-center justify-center rounded-md ${
        onPrimary ? "bg-primary-foreground" : "bg-primary"
      }`}
    >
      <svg
        viewBox="0.35 1.05 23 23"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`size-3.5 ${onPrimary ? "text-primary" : "text-primary-foreground"}`}
      >
        <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
        <path d="m15 5 4 4" />
        <path d="M2.6 22.1c1.3 1 3 1.2 4.4.3" />
        <path d="M8.1 21.8c1.1-.3 2.3-.1 3.2.6" />
        <path d="M12.4 21.8c.6 0 1.2.2 1.6.6" />
      </svg>
    </span>
  );
}

export function Navbar({
  roomDetails,
  roomActions,
  tone = "default",
}: {
  roomDetails?: ReactNode;
  roomActions?: ReactNode;
  tone?: "default" | "on-primary";
} = {}) {
  const { user, userToken } = useUserStore();
  const onPrimary = tone === "on-primary";
  const snowfallPreference = <SnowfallPreference {...snowfallOptions} />;
  const profile =
    userToken && user?.success ? (
      <UserCard roomNoun="Scribble room" appearance={snowfallPreference} />
    ) : (
      <AppearanceDialog>{snowfallPreference}</AppearanceDialog>
    );

  if (roomDetails) {
    return (
      <nav
        aria-label="Room navigation"
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
      >
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-md text-sm font-bold"
          >
            <BrandMark />
            Scribble
          </Link>
          {roomDetails}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {roomActions}
          <div className="flex max-w-full items-center gap-1.5 border-l pl-2 [&>[data-slot=dialog-trigger]]:mr-0 [&_[data-slot=profile-name]]:max-w-28">
            {profile}
            <ModeToggle />
            <LogoutBtn />
          </div>
        </div>
      </nav>
    );
  }

  return (
    <SharedNavbar
      className={
        onPrimary
          ? "flex w-full flex-wrap items-center justify-between gap-y-2 px-5 py-3 sm:px-10 md:py-4 lg:px-14"
          : "mb-3 flex w-full flex-wrap items-center justify-between gap-y-2 px-1 pb-1 md:mb-6 md:px-2"
      }
      right={
        <>
          {profile}
          <div className="ml-auto flex shrink-0 items-center gap-2.5 md:ml-0">
            <SnowfallShortcut {...snowfallOptions} />
            <ModeToggle />
            <LogoutBtn />
          </div>
        </>
      }
      brand={
        <Link href={"/"}>
          <div className="flex items-center gap-2">
            <Effect
              slide={{ direction: "up", offset: 8 }}
              fade
              delay={150}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="inline-flex"
            >
              <BrandMark onPrimary={onPrimary} />
            </Effect>
            <h1
              className={
                onPrimary
                  ? "text-base font-bold text-primary-foreground"
                  : "text-primary text-base font-bold"
              }
            >
              <SplittingText
                text="Scribble"
                type="words"
                initial={{ y: 8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                stagger={0.15}
              />
            </h1>
          </div>
        </Link>
      }
    />
  );
}

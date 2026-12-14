"use client";

import { LogoutBtn } from "@workspace/game-ui/components/logout-btn";
import { ModeToggle } from "@workspace/game-ui/components/mode-toggle";
import { Navbar as SharedNavbar } from "@workspace/game-ui/components/navbar";
import { UserCard } from "@workspace/game-ui/components/user-card";
import { Kanban } from "lucide-react";
import Link from "next/link";

export function Navbar() {
  return (
    <SharedNavbar
      className="-mx-2 -mt-2 flex min-h-16 flex-wrap items-center justify-between gap-2 rounded-t-2xl bg-[var(--poker-banner)] px-4 py-3 text-[var(--poker-paper)] md:-mx-4 md:-mt-5 md:rounded-t-3xl md:px-8 [&>div]:min-w-0 [&>div]:flex-wrap [&>div]:gap-1.5 [&>div]:text-foreground [&>div>button]:mr-0 [&>div>button]:bg-background"
      brand={
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <Kanban
            aria-hidden="true"
            className="size-7 shrink-0 text-[var(--poker-gold)]"
          />
          <span className="text-xl font-bold tracking-tight sm:text-2xl">
            Poker Planner
          </span>
        </Link>
      }
      right={
        <>
          <UserCard roomNoun="poker room" showRole />
          <ModeToggle />
          <LogoutBtn />
        </>
      }
    />
  );
}

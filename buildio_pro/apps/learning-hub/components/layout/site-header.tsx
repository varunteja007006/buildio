"use client";

import { ModeToggle } from "@workspace/game-ui/components/mode-toggle";
import { Button } from "@workspace/ui/components/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet";
import { BookOpen, Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AuthControl } from "@/components/auth/auth-control";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import type { ManifestCollection } from "@/lib/content";

export function SiteHeader({
  collections,
}: {
  collections: ManifestCollection[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-2 px-3 sm:px-4">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Open navigation"
              >
                <Menu aria-hidden="true" />
              </Button>
            }
          />
          <SheetContent side="left" className="w-80 p-0">
            <SheetHeader className="border-b">
              <SheetTitle className="flex items-center gap-2">
                <BookOpen className="size-4 text-primary" aria-hidden="true" />
                Learning Hub
              </SheetTitle>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              <SidebarNav
                collections={collections}
                onNavigate={() => setOpen(false)}
              />
            </div>
          </SheetContent>
        </Sheet>
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-semibold tracking-tight sm:text-base"
        >
          <BookOpen className="size-5 text-primary" aria-hidden="true" />
          Learning Hub
        </Link>
        <div className="ms-auto flex items-center gap-2">
          <AuthControl />
          <ModeToggle />
        </div>
      </div>
    </header>
  );
}

"use client";

import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { BookOpen, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { SidebarNav } from "@/components/layout/sidebar-nav";
import { useProgress } from "@/hooks/use-progress";
import type { ManifestCollection } from "@/lib/content";

/** Desktop-only sidebar with a collapse-to-rail toggle. */
export function AppSidebar({
  collections,
}: {
  collections: ManifestCollection[];
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "sticky top-14 hidden h-[calc(100dvh-3.5rem)] shrink-0 flex-col border-e lg:flex",
        collapsed ? "w-14" : "w-72",
      )}
    >
      <div className="min-h-0 flex-1 overflow-y-auto py-4">
        {collapsed ? (
          <CollapsedRail collections={collections} />
        ) : (
          <div className="pe-2 ps-3">
            <SidebarNav collections={collections} />
          </div>
        )}
      </div>
      <div className="border-t p-2">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start"
          onClick={() => setCollapsed((value) => !value)}
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <PanelLeftOpen aria-hidden="true" />
          ) : (
            <PanelLeftClose aria-hidden="true" />
          )}
          {!collapsed && <span>Collapse</span>}
        </Button>
      </div>
    </aside>
  );
}

function CollapsedRail({
  collections,
}: {
  collections: ManifestCollection[];
}) {
  const pathname = usePathname();
  const { rows } = useProgress();

  return (
    <nav
      aria-label="Learning modules"
      className="grid justify-items-center gap-1 px-2"
    >
      {collections
        .flatMap((collection) => collection.sections)
        .flatMap((section) => section.modules)
        .map((module) => {
          const completed = rows.get(module.id)?.status === "completed";
          return (
            <Link
              key={module.id}
              href={`/${module.id}`}
              title={module.title}
              aria-label={module.title}
              aria-current={pathname === `/${module.id}` ? "page" : undefined}
              className={cn(
                "rounded-lg p-2 transition-colors",
                pathname === `/${module.id}`
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <BookOpen
                className={cn("size-4", completed && "text-primary")}
                aria-hidden="true"
              />
            </Link>
          );
        })}
    </nav>
  );
}

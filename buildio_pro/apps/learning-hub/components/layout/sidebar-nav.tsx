"use client";

import { cn } from "@workspace/ui/lib/utils";
import { BookOpen, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useProgress } from "@/hooks/use-progress";
import type { ManifestCollection } from "@/lib/content";

/**
 * Collections → sections → modules tree with completion ticks and the active
 * module highlight. Shared by the desktop sidebar and the mobile Sheet.
 */
export function SidebarNav({
  collections,
  onNavigate,
}: {
  collections: ManifestCollection[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { isAuthenticated, rows } = useProgress();

  return (
    <nav aria-label="Learning modules" className="grid gap-5 text-sm">
      {collections.map((collection) => (
        <div key={collection.id} className="grid gap-4">
          <p className="px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {collection.title}
          </p>
          {collection.sections.map((section) => {
            const completedInSection = section.modules.filter(
              (module) => rows.get(module.id)?.status === "completed",
            ).length;
            return (
              <div key={section.id} className="grid gap-0.5">
                <p className="flex items-center gap-2 px-2 py-1 text-xs font-medium text-muted-foreground">
                  <span className="min-w-0 flex-1 truncate">{section.title}</span>
                  {isAuthenticated && (
                    <span className="tabular-nums">
                      {completedInSection}/{section.modules.length}
                    </span>
                  )}
                </p>
                {section.modules.map((module) => (
                  <ModuleLink
                    key={module.id}
                    href={`/${module.id}`}
                    label={module.number ? `${module.number} · ${module.title}` : module.title}
                    active={pathname === `/${module.id}`}
                    completed={isAuthenticated && rows.get(module.id)?.status === "completed"}
                    onNavigate={onNavigate}
                  />
                ))}
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function ModuleLink({
  href,
  label,
  active,
  completed,
  onNavigate,
}: {
  href: string;
  label: string;
  active: boolean;
  completed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors",
        active
          ? "bg-primary/10 font-medium text-primary"
          : "text-foreground/80 hover:bg-accent hover:text-accent-foreground",
      )}
    >
      {completed ? (
        <CheckCircle2 className="size-4 shrink-0 text-primary" aria-label="Completed" />
      ) : (
        <BookOpen className="size-4 shrink-0 text-muted-foreground/70" aria-hidden="true" />
      )}
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </Link>
  );
}

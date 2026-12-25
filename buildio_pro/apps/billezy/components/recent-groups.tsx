"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { Button } from "@workspace/ui/components/button";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  clearRecentGroups,
  forgetGroup,
  readRecentGroups,
} from "@/lib/recent-groups";
import type { RecentGroup } from "@/lib/recent-groups";

export function RecentGroups() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const synced = useQuery(api.billRecents.list, isAuthenticated ? {} : "skip");
  const forget = useMutation(api.billRecents.forget);
  const migrate = useMutation(api.billRecents.migrate);
  const [local, setGroups] = useState<RecentGroup[]>([]);

  useEffect(() => {
    const refresh = () => setGroups(readRecentGroups());
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  // First sign-in: move anonymous history into the account, then drop the
  // local copy. On failure the local history is kept (and retried next mount).
  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    const pending = readRecentGroups();
    if (!pending.length) return;
    void migrate({
      groupIds: pending.map((group) => group.groupId as Id<"bill_groups">),
    })
      .then(() => clearRecentGroups())
      .catch(() =>
        toast.error("Could not move your recent bills into your account."),
      );
  }, [isAuthenticated, isLoading, migrate]);

  const groups = isAuthenticated ? synced : local;
  if (isLoading || !groups?.length) return null;

  function remove(groupId: string) {
    if (isAuthenticated) {
      void forget({ groupId: groupId as Id<"bill_groups"> }).catch(() =>
        toast.error("Could not remove the link. Please try again."),
      );
    } else {
      forgetGroup(groupId);
      setGroups(readRecentGroups());
    }
  }

  return (
    <section className="w-full space-y-2" aria-labelledby="recent-groups-title">
      <h2 id="recent-groups-title" className="font-semibold">
        Recent bills
      </h2>
      <p className="text-xs text-muted-foreground">
        {isAuthenticated
          ? "Synced with your Google account."
          : "Saved only in this browser."}{" "}
        Removing a link does not delete the bill.
      </p>
      <ul className="divide-y rounded-lg border">
        {groups.map((group) => (
          <li
            key={group.groupId}
            className="flex min-w-0 items-center gap-2 px-3"
          >
            <Link
              href={`/group/${group.groupId}`}
              className="min-w-0 flex-1 rounded-sm py-3 text-sm hover:underline focus-visible:outline-2"
            >
              <span className="block truncate font-medium">{group.name}</span>
            </Link>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${group.name} from recent bills`}
              onClick={() => remove(group.groupId)}
            >
              <X aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

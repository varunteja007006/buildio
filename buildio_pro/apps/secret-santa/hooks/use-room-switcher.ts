"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { usePaginatedQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";

export function useRoomSwitcher(open: boolean) {
  const { userToken } = useUserStore();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 200);
    return () => clearTimeout(timer);
  }, [search]);
  const { results, status, loadMore } = usePaginatedQuery(
    api.santaRooms.listForSwitcher,
    open && userToken ? { userToken, search: query } : "skip",
    { initialNumItems: 10 },
  );
  const viewport = useRef<HTMLDivElement>(null);
  const loadTrigger = useRef<HTMLDivElement>(null);
  const searching = search.trim() !== query;

  useEffect(() => {
    if (!open || searching || status !== "CanLoadMore") return;
    // A search can have no matches in a page; keep looking beyond that page.
    if (results.length < 10) {
      loadMore(10);
      return;
    }
    if (!viewport.current || !loadTrigger.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          observer.disconnect();
          loadMore(10);
        }
      },
      { root: viewport.current },
    );
    observer.observe(loadTrigger.current);
    return () => observer.disconnect();
  }, [open, searching, status, loadMore, results.length]);

  return {
    search,
    setSearch,
    rooms: results,
    status,
    loading:
      searching || status === "LoadingFirstPage" || status === "LoadingMore",
    viewport,
    loadTrigger,
    loadMore: () => {
      if (!searching && status === "CanLoadMore") loadMore(10);
    },
  };
}

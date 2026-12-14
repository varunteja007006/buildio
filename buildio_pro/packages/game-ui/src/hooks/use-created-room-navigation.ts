"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

export function useCreatedRoomNavigation() {
  const router = useRouter();
  const [isOpening, startTransition] = useTransition();
  const [isCreating, setIsCreating] = useState(false);
  const creating = useRef(false);
  const loadingToast = useRef<string | number>(undefined);
  const mounted = useRef(false);

  const clearOpening = useCallback(() => {
    if (loadingToast.current !== undefined) {
      toast.dismiss(loadingToast.current);
      loadingToast.current = undefined;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearOpening();
    };
  }, [clearOpening]);

  useEffect(() => {
    if (!isOpening) clearOpening();
  }, [clearOpening, isOpening]);

  const isBlocked = useCallback(
    () => creating.current || loadingToast.current !== undefined,
    [],
  );

  function beginCreation() {
    if (isBlocked()) return false;
    creating.current = true;
    setIsCreating(true);
    return true;
  }

  function finishCreation() {
    creating.current = false;
    setIsCreating(false);
  }

  function openCreatedRoom(href: string) {
    if (!mounted.current) return;
    loadingToast.current = toast.loading("Opening your new room…");
    startTransition(() => router.push(href));
  }

  return {
    isCreating,
    isOpening,
    isBlocked,
    beginCreation,
    finishCreation,
    openCreatedRoom,
  };
}

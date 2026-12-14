"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

const readGuest = () => localStorage.getItem("userToken") ?? "";
const serverGuest = () => "";

export function useStoredGuest() {
  return useSyncExternalStore(subscribe, readGuest, serverGuest);
}

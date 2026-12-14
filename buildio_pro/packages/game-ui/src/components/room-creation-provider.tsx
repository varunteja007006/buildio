"use client";

import { createContext, useContext, type ReactNode } from "react";

import { useCreatedRoomNavigation } from "../hooks/use-created-room-navigation";

const RoomCreationContext = createContext<ReturnType<
  typeof useCreatedRoomNavigation
> | null>(null);

export function RoomCreationProvider({ children }: { children: ReactNode }) {
  const creation = useCreatedRoomNavigation();

  return (
    <RoomCreationContext.Provider value={creation}>
      {children}
    </RoomCreationContext.Provider>
  );
}

export function useRoomCreation() {
  return useContext(RoomCreationContext);
}

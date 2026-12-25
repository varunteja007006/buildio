"use client";

import { Button } from "@workspace/ui/components/button";
import Link from "next/link";
import { useEffect } from "react";

import { Navbar } from "@/components/navbar";
import { getGameError } from "@/lib/game-error";

export default function RoomError({
  error,
  retry,
}: Readonly<{
  error: unknown;
  retry: () => void;
}>) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="space-y-4 p-4">
      <Navbar />
      <p className="text-destructive" role="alert">
        {getGameError(error, "This room is no longer available.")}
      </p>
      <div className="flex gap-3">
        <Button onClick={retry}>Try again</Button>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/rooms">Back to rooms</Link>}
        />
      </div>
    </div>
  );
}
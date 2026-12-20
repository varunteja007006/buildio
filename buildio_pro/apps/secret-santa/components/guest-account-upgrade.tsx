"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { GoogleSignInButton } from "@workspace/ui/components/google-sign-in-button";
import Link from "next/link";

import { useGuestAccountUpgrade } from "@/hooks/use-guest-account-upgrade";

type Upgrade = ReturnType<typeof useGuestAccountUpgrade>;
type Blocker = Extract<
  Upgrade["preview"],
  { status: "blocked" }
>["rooms"][number];

const blockerCopy: Record<Blocker["reason"], string> = {
  drawnOverlap:
    "Both profiles joined this room. Ask the host to reset the draw before retrying. A reset clears everyone’s assignments and closes their private chats.",
  scheduledRoster:
    "The scheduled draw needs at least two participants after merging. Ask the host to cancel the schedule or invite another participant.",
  inconsistent:
    "This room’s saved draw or membership could not be verified. Ask the host to review the room before retrying.",
};

function UpgradeDetails({ upgrade }: { upgrade: Upgrade }) {
  if (upgrade.loading) return <p role="status">Loading your account…</p>;
  if (!upgrade.started) {
    return (
      <p>
        Open your guest profile settings and choose{" "}
        <strong>Save my account with Google</strong>.
      </p>
    );
  }

  const { preview } = upgrade;
  switch (preview?.status) {
    case "ready":
      return (
        <>
          <p>
            Combine <strong>{preview.sourceName}</strong> with your signed-in
            profile, <strong>{preview.destinationName}</strong>.
          </p>
          <ul className="list-inside list-disc space-y-1">
            <li>
              {preview.roomCount} {preview.roomCount === 1 ? "room" : "rooms"}{" "}
              with guest content
            </li>
            <li>
              {preview.wishlistCount}{" "}
              {preview.wishlistCount === 1 ? "wishlist item" : "wishlist items"}
            </li>
          </ul>
          <p>
            {preview.keepGuestName
              ? "Your guest name and preferences will carry over."
              : "Your Google profile name and existing preferences will carry over. Missing preferences will come from your guest profile."}
          </p>
        </>
      );
    case "blocked":
      return (
        <>
          <p>
            Your merge is paused. Both profiles still have access to their own
            rooms.
          </p>
          <ul
            className="max-h-64 space-y-3 overflow-y-auto"
            aria-label="Rooms blocking the merge"
          >
            {preview.rooms.map((room) => (
              <li key={room.roomCode} className="rounded-md border p-3">
                <strong>
                  {room.roomName} ({room.roomCode})
                </strong>
                <p>{blockerCopy[room.reason]}</p>
              </li>
            ))}
          </ul>
          <p>
            This preview updates as rooms change. Return to your guest profile
            if you need to act as host.
          </p>
        </>
      );
    case "completed":
      return <p role="status">Account saved. Opening your rooms…</p>;
    case "oversized":
      return (
        <p>
          This guest profile has too much content for one automatic merge. Your
          rooms and wishlists are still available through your guest profile.
        </p>
      );
    case "inconsistent":
      return (
        <p>
          Some saved room records could not be verified. Your guest profile is
          still available.
        </p>
      );
    case "unavailable":
      return (
        <p>
          We couldn’t verify this guest profile for your Google account. Return
          to your rooms and start again from your guest profile.
        </p>
      );
  }

  if (upgrade.isAuthenticated)
    return <p role="status">Checking what will carry over…</p>;
  if (!upgrade.guestAvailable) {
    return <p>Open the browser where you joined as a guest and start again.</p>;
  }
  return (
    <p>
      Choose the Google account you want to use, then review the rooms and
      wishlists you’ll carry over.
    </p>
  );
}

export function GuestAccountUpgrade() {
  const upgrade = useGuestAccountUpgrade();
  const { preview } = upgrade;

  return (
    <Card className="santa-letter mx-auto my-8 w-full max-w-xl">
      <CardHeader>
        <CardTitle>
          <h1>Save your Secret Santa account</h1>
        </CardTitle>
        <CardDescription>
          Use Google to access your rooms and wishlists on any device.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <UpgradeDetails upgrade={upgrade} />
        {upgrade.error && (
          <p role="alert" className="text-destructive">
            {upgrade.error}
          </p>
        )}
      </CardContent>
      {!upgrade.loading && (
        <CardFooter className="flex flex-wrap gap-2">
          {!upgrade.started ? (
            <Button nativeButton={false} render={<Link href="/rooms" />}>
              Go to rooms
            </Button>
          ) : (
            preview?.status !== "completed" && (
              <>
                {preview?.status === "ready" && (
                  <Button disabled={upgrade.pending} onClick={upgrade.confirm}>
                    Confirm and save
                  </Button>
                )}
                {!upgrade.isAuthenticated && upgrade.guestAvailable && (
                  <GoogleSignInButton
                    pending={upgrade.pending}
                    onClick={upgrade.connect}
                  />
                )}
                {upgrade.hadGoogleSession && (
                  <Button
                    variant="outline"
                    disabled={upgrade.pending}
                    onClick={() => void upgrade.cancel(false)}
                  >
                    Cancel
                  </Button>
                )}
                {(!upgrade.hadGoogleSession ||
                  preview?.status === "blocked") && (
                  <Button
                    variant="outline"
                    disabled={upgrade.pending}
                    onClick={() => void upgrade.cancel(true)}
                  >
                    Return to guest profile
                  </Button>
                )}
              </>
            )
          )}
        </CardFooter>
      )}
    </Card>
  );
}

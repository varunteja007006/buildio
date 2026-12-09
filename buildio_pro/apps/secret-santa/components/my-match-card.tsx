"use client";

import { AutoHeight } from "@workspace/ui/components/animate-ui/primitives/effects/auto-height";
import { FadePresence } from "@workspace/ui/components/animate-ui/primitives/effects/fade-presence";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { useId, useState } from "react";

import { LetterStamp } from "@/components/atoms/letter-stamp";
import { MatchEnvelope } from "@/components/molecules/match-envelope";
import { RecipientWishlist } from "@/components/recipient-wishlist";

export function MyMatchCard({
  status,
  myRecipientUsername,
}: Readonly<{
  status: "lobby" | "drawn";
  myRecipientUsername?: string;
}>) {
  return (
    <MatchCard
      key={`${status}:${myRecipientUsername ?? ""}`}
      status={status}
      myRecipientUsername={myRecipientUsername}
    />
  );
}

function MatchCard({
  status,
  myRecipientUsername,
}: Readonly<{
  status: "lobby" | "drawn";
  myRecipientUsername?: string;
}>) {
  const [isRecipientVisible, setIsRecipientVisible] = useState(false);
  const [hasRevealed, setHasRevealed] = useState(false);
  const [isCelebrating, setIsCelebrating] = useState(false);
  const recipientId = useId();
  const recipient = status === "drawn" ? myRecipientUsername : undefined;

  function toggleRecipient() {
    if (isRecipientVisible) {
      setIsCelebrating(false);
    } else if (recipient && !hasRevealed) {
      setHasRevealed(true);
      setIsCelebrating(
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      );
    }
    setIsRecipientVisible((visible) => !visible);
  }

  return (
    <Card className="santa-letter">
      <CardHeader>
        <CardTitle className="santa-card-heading">
          <LetterStamp />
          Your Christmas secret
        </CardTitle>
        <CardDescription>
          Your match is private unless everyone agrees to share the draw with
          the host.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <MatchEnvelope
          open={isRecipientVisible}
          celebrating={isCelebrating}
          recipientName={recipient}
          disabled={!recipient}
          recipientId={recipientId}
          onToggle={toggleRecipient}
          onAnimationEnd={() => setIsCelebrating(false)}
        />
        {!recipient && (
          <p className="mt-2 text-center text-sm text-muted-foreground">
            {status === "drawn"
              ? "Your match is being prepared."
              : "Your host hasn’t drawn names yet."}
          </p>
        )}
        <AutoHeight
          id={recipientId}
          deps={[isRecipientVisible]}
          initial={false}
        >
          <FadePresence
            visible={isRecipientVisible && Boolean(recipient)}
            className="pt-5 pb-1"
          >
            <RecipientWishlist />
          </FadePresence>
        </AutoHeight>
      </CardContent>
    </Card>
  );
}

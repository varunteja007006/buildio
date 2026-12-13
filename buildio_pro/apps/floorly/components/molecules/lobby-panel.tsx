"use client";

import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { ArrowRight, DoorOpen, Sparkles } from "lucide-react";
import { useState, type SyntheticEvent } from "react";

type LobbyPanelProps = {
  busy: boolean;
  error: string | null;
  onCreate: (name: string) => void;
  onJoin: (inviteCode: string) => void;
  onPreview: () => void;
};

export function LobbyPanel({
  busy,
  error,
  onCreate,
  onJoin,
  onPreview,
}: LobbyPanelProps) {
  const [officeName, setOfficeName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  function submitCreate(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!officeName.trim())
      return setFormError("Give your office a name to get started.");
    setFormError(null);
    onCreate(officeName.trim());
  }

  function submitJoin(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!inviteCode.trim())
      return setFormError("Enter the invite code your teammate shared.");
    setFormError(null);
    onJoin(inviteCode.trim());
  }

  return (
    <section className="floorly-lobby" aria-labelledby="lobby-title">
      <div className="floorly-lobby-copy">
        <div>
          <p className="floorly-eyebrow">Your team, in one place</p>
          <h2 id="lobby-title">Start with an office</h2>
          <p>Make a shared space or join one with an invite.</p>
        </div>
        <Button
          variant="ghost"
          className="floorly-preview-button"
          type="button"
          onClick={onPreview}
        >
          <Sparkles /> Take a look around <ArrowRight />
        </Button>
      </div>
      <div className="floorly-lobby-forms">
        <form className="floorly-form-card" onSubmit={submitCreate}>
          <span className="floorly-form-icon">01</span>
          <h2>Open your office</h2>
          <p>Set up a cozy space for your team.</p>
          <label htmlFor="office-name">Office name</label>
          <Input
            id="office-name"
            value={officeName}
            maxLength={48}
            onChange={(event) => setOfficeName(event.target.value)}
            placeholder="The Monday Club"
            disabled={busy}
          />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Opening…" : "Create an office"}
            <ArrowRight />
          </Button>
        </form>
        <form
          className="floorly-form-card floorly-join-card"
          onSubmit={submitJoin}
        >
          <span className="floorly-form-icon">
            <DoorOpen size={17} />
          </span>
          <h2>Join your team</h2>
          <p>Already have an invite? You’re expected.</p>
          <label htmlFor="invite-code">Invite code</label>
          <Input
            id="invite-code"
            value={inviteCode}
            maxLength={32}
            onChange={(event) => setInviteCode(event.target.value)}
            placeholder="Paste your team's invite code"
            disabled={busy}
          />
          <Button
            type="submit"
            variant="outline"
            className="w-full"
            disabled={busy}
          >
            {busy ? "Joining…" : "Join office"}
            <ArrowRight />
          </Button>
        </form>
        {(error || formError) && (
          <p className="floorly-form-error" role="alert">
            {formError ?? error}
          </p>
        )}
      </div>
    </section>
  );
}

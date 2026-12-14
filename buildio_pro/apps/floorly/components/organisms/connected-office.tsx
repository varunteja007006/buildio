"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@workspace/floorly-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/floorly-convex-backend/convex/_generated/dataModel";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { useMutation, useQuery } from "convex/react";
import { useRef, useState } from "react";

import { LobbyPanel } from "@/components/molecules/lobby-panel";
import { OfficeHeader } from "@/components/molecules/office-header";
import { useOfficeSession } from "@/hooks/use-office-session";
import { AVATAR_COLORS } from "@/lib/office-map";
import type { AvatarColor } from "@/lib/types";

import { OfficeRoom } from "./office-room";
import { PreviewOffice } from "./preview-office";

function ActiveOffice({
  officeId,
  onLeave,
}: {
  officeId: Id<"offices">;
  onLeave: () => void;
}) {
  const session = useOfficeSession(officeId);
  const [notice, setNotice] = useState<string | null>(null);
  async function invite() {
    if (!session.state) return;
    try {
      await navigator.clipboard.writeText(session.state.office.inviteCode);
      setNotice("Invite code copied. Share it with your team.");
    } catch {
      setNotice(`Invite code: ${session.state.office.inviteCode}`);
    }
  }
  if (session.error || !session.ready || !session.self || !session.state)
    return (
      <main className="p-12 text-center">
        <p role={session.error ? "alert" : "status"}>
          {session.error ?? "Opening the floor…"}
        </p>
        <Button onClick={onLeave} variant="outline" className="mt-4">
          Back to lobby
        </Button>
      </main>
    );
  return (
    <>
      {(session.error || notice) && (
        <p
          role={session.error ? "alert" : "status"}
          className="mx-auto mt-4 max-w-3xl rounded-xl bg-muted px-5 py-3 text-center text-sm [&[role=alert]]:text-destructive"
        >
          {session.error ?? notice}
        </p>
      )}
      <OfficeRoom
        office={session.state.office}
        self={session.self}
        colleagues={session.state.colleagues.map((person) =>
          person.isSelf ? session.self! : person,
        )}
        messages={session.messages}
        onMove={session.onMove}
        onLeave={onLeave}
        onSend={session.send}
        onInvite={() => void invite()}
        getVoiceToken={session.getVoiceToken}
      />
    </>
  );
}

export function ConnectedOffice() {
  const { signOut } = useAuthActions();
  const offices = useQuery(api.offices.mine, {});
  const create = useMutation(api.offices.create);
  const join = useMutation(api.offices.join);
  const [officeId, setOfficeId] = useState<Id<"offices"> | null>(null);
  const [preview, setPreview] = useState(false);
  const [name, setName] = useState("");
  const nameInput = useRef<HTMLInputElement>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [color, setColor] = useState<AvatarColor>("mint");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open(value: string, creating: boolean) {
    if (busy) return;
    // Read the displayed value as well, including browser autofill before an input event.
    const displayName = (nameInput.current?.value ?? name).trim();
    if (!displayName) {
      setNameError("Choose your display name first.");
      nameInput.current?.focus();
      return;
    }
    setNameError(null);
    setError(null);
    setBusy(true);
    try {
      const profile = { displayName, color };
      if (creating)
        setOfficeId((await create({ name: value, ...profile })).officeId);
      else setOfficeId(await join({ inviteCode: value.trim(), ...profile }));
    } catch {
      setError(
        creating
          ? "Couldn't create the office. Check the name and try again."
          : "Couldn't join. Check the invite code; the office may also be full.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (officeId)
    return (
      <ActiveOffice
        key={officeId}
        officeId={officeId}
        onLeave={() => setOfficeId(null)}
      />
    );
  if (preview) return <PreviewOffice onLeave={() => setPreview(false)} />;
  return (
    <main className="mx-auto max-w-5xl px-6 py-6">
      <OfficeHeader
        office={null}
        preview={false}
        onLeave={() =>
          void signOut().catch(() =>
            setError("Couldn't sign out. Please try again."),
          )
        }
        onInvite={() => {}}
      />
      <section className="mx-auto mt-12 max-w-3xl">
        <p className="text-xs uppercase tracking-[0.2em] text-primary">
          A new kind of together
        </p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight">
          Where are we working today?
        </h1>
        <div className="my-7 grid gap-3 rounded-2xl border bg-card p-5 text-card-foreground">
          <label className="grid gap-2 text-sm">
            Your display name
            <Input
              ref={nameInput}
              id="floorly-display-name"
              name="displayName"
              autoComplete="nickname"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (e.target.value.trim()) setNameError(null);
              }}
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "floorly-name-error" : undefined}
              maxLength={32}
              placeholder="What should teammates call you?"
            />
          </label>
          {nameError && (
            <p
              id="floorly-name-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {nameError}
            </p>
          )}
          <fieldset>
            <legend className="mb-2 text-sm">Your avatar color</legend>
            <div className="flex gap-3">
              {Object.entries(AVATAR_COLORS).map(([key, value]) => (
                <button
                  key={key}
                  type="button"
                  aria-label={key}
                  aria-pressed={color === key}
                  onClick={() => setColor(key as AvatarColor)}
                  className="size-8 rounded-full border-2 border-card outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-ring"
                  style={{ backgroundColor: value }}
                />
              ))}
            </div>
          </fieldset>
        </div>
        <LobbyPanel
          busy={busy}
          error={error}
          onCreate={(value) => void open(value, true)}
          onJoin={(value) => void open(value, false)}
          onPreview={() => setPreview(true)}
        />
        {!!offices?.length && (
          <section className="mt-8">
            <h2 className="mb-3 text-lg font-semibold">Your offices</h2>
            <div className="flex flex-wrap gap-3">
              {offices.map((office) => (
                <Button
                  key={office.id}
                  variant="outline"
                  onClick={() => setOfficeId(office.id as Id<"offices">)}
                >
                  {office.name} →
                </Button>
              ))}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}

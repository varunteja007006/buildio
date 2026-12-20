"use client";

import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { useId } from "react";

import type { useProfileAutosave } from "../hooks/use-profile-autosave";
import { displayNameSchema } from "../lib/validators";
import { ProfileEmojiPreference, RolePreference } from "./profile-preferences";

export function ProfileForm({
  id,
  profile,
  roomNoun,
  showRole,
  fallbackEmoji,
}: {
  id: string;
  profile: ReturnType<typeof useProfileAutosave>;
  roomNoun: string;
  showRole: boolean;
  fallbackEmoji?: string;
}) {
  const inputId = useId();
  const invalidName =
    Boolean(profile.error) &&
    !displayNameSchema.max(profile.nameLimit).safeParse(profile.draft.name)
      .success;

  return (
    <form
      id={id}
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        void profile.save();
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor={inputId}>Display name</Label>
        <p
          id={`${inputId}-description`}
          className="text-sm text-muted-foreground"
        >
          Your new name appears in every room that uses this profile.
          {profile.nameLimit < 100 &&
            ` Names can be up to ${profile.nameLimit} characters.`}
        </p>
        <Input
          id={inputId}
          value={profile.draft.name}
          maxLength={profile.nameLimit}
          aria-invalid={invalidName}
          aria-describedby={`${inputId}-description${invalidName ? ` ${id}-error` : ""}`}
          onChange={(event) => profile.update({ name: event.target.value })}
          onCompositionStart={() => profile.setComposing(true)}
          onCompositionEnd={() => profile.setComposing(false)}
        />
      </div>
      <ProfileEmojiPreference
        emoji={profile.draft.emoji}
        fallbackEmoji={fallbackEmoji}
        roomNoun={roomNoun}
        onChange={(emoji) => profile.update({ emoji })}
      />
      {showRole && (
        <RolePreference
          role={profile.draft.role}
          onChange={(role) => profile.update({ role })}
        />
      )}
      {profile.error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {profile.error}
        </p>
      )}
    </form>
  );
}

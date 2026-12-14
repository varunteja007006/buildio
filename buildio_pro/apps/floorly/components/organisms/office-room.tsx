"use client";

import { Button } from "@workspace/ui/components/button";
import { useState } from "react";

import { ChatPanel } from "@/components/molecules/chat-panel";
import { OfficeHeader } from "@/components/molecules/office-header";
import { TeamPanel } from "@/components/molecules/team-panel";
import { VoiceControls } from "@/components/molecules/voice-controls";
import { useOfficeVoice } from "@/hooks/use-office-voice";
import type {
  Colleague,
  OfficeMessage,
  OfficeSummary,
  Position,
} from "@/lib/types";

import { OfficeCanvas } from "./office-canvas";

type Props = {
  office: OfficeSummary;
  preview?: boolean;
  self: Colleague;
  colleagues: Colleague[];
  messages: OfficeMessage[];
  onMove: (position: Position) => void;
  onLeave: () => void;
  onSend: (text: string) => Promise<void>;
  onInvite: () => void;
  getVoiceToken?: () => Promise<{
    token: string;
    url: string;
    identity: string;
  }>;
};

export function OfficeRoom({
  office,
  preview = false,
  self,
  colleagues,
  messages,
  onMove,
  onLeave,
  onSend,
  onInvite,
  getVoiceToken,
}: Props) {
  const [panel, setPanel] = useState("People");
  const voice = useOfficeVoice({ self, colleagues, getToken: getVoiceToken });
  return (
    <main className="mx-auto max-w-[1600px] px-4 py-5 md:px-8">
      <OfficeHeader
        office={office}
        preview={preview}
        onLeave={() => {
          voice.disconnect();
          onLeave();
        }}
        onInvite={onInvite}
      />
      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0 rounded-3xl border bg-card p-3 text-card-foreground shadow-sm md:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-2">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Current area · {self.zone}
              </p>
              <h1 className="mt-1 font-serif text-xl font-semibold">
                {office.name}
              </h1>
            </div>
            <span className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground">
              {preview ? "Local preview" : "Live office"}
            </span>
          </div>
          <OfficeCanvas colleagues={colleagues} self={self} onMove={onMove} />
          <div className="mt-5 border-t pt-4">
            <VoiceControls
              connected={voice.connected}
              connecting={voice.connecting}
              muted={voice.muted}
              error={voice.error}
              disabled={preview || !getVoiceToken}
              onConnect={() => void voice.connect()}
              onMute={() => void voice.toggleMute()}
              onDisconnect={voice.disconnect}
            />
            {voice.connected && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void voice.resumeAudio()}
              >
                Resume audio
              </Button>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              {preview
                ? "You're exploring locally. Team presence, chat and voice become available in a connected office."
                : "Voice is opt-in. You'll hear nearby colleagues in the same area. These are shared spaces, not private meeting rooms."}
            </p>
          </div>
        </section>
        <aside className="grid min-w-0 content-start gap-3">
          <div className="flex gap-2 xl:hidden">
            {["People", "Chat"].map((name) => (
              <Button
                key={name}
                className="h-11 flex-1"
                aria-pressed={panel === name}
                variant={panel === name ? "default" : "outline"}
                onClick={() => setPanel(name)}
              >
                {name}
              </Button>
            ))}
          </div>
          <div className={panel === "People" ? "" : "hidden xl:block"}>
            <TeamPanel colleagues={colleagues} selfId={self.id} />
          </div>
          <div className={panel === "Chat" ? "" : "hidden xl:block"}>
            <ChatPanel messages={messages} onSend={onSend} disabled={preview} />
          </div>
        </aside>
      </div>
    </main>
  );
}

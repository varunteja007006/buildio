import { Button } from "@workspace/ui/components/button";
import { Headphones, Mic, MicOff, Phone, PhoneOff } from "lucide-react";

type VoiceControlsProps = {
  connected: boolean;
  connecting: boolean;
  muted: boolean;
  error: string | null;
  disabled?: boolean;
  onConnect: () => void;
  onMute: () => void;
  onDisconnect: () => void;
};

export function VoiceControls({
  connected,
  connecting,
  muted,
  error,
  disabled = false,
  onConnect,
  onMute,
  onDisconnect,
}: VoiceControlsProps) {
  return (
    <section className="floorly-voice" aria-label="Voice controls">
      <span
        className={`floorly-voice-indicator ${connected ? "is-connected" : ""}`}
      >
        <Headphones size={16} />
        {connecting
          ? "Connecting…"
          : connected
            ? "Voice connected"
            : "Voice is off"}
      </span>
      <div className="floorly-voice-actions">
        {connected ? (
          <>
            <Button
              variant="outline"
              onClick={onMute}
              disabled={disabled}
              aria-pressed={muted}
            >
              {muted ? <MicOff /> : <Mic />}
              {muted ? "Unmute" : "Mute"}
            </Button>
            <Button
              variant="destructive"
              onClick={onDisconnect}
              disabled={disabled}
            >
              <PhoneOff /> Leave voice
            </Button>
          </>
        ) : (
          <Button onClick={onConnect} disabled={disabled || connecting}>
            <Phone />
            {connecting ? "Connecting…" : "Join voice"}
          </Button>
        )}
      </div>
      {error && (
        <p className="floorly-inline-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

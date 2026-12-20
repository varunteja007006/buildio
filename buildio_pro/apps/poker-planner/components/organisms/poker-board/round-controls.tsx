import { Button } from "@workspace/ui/components/button";
import { Eye, LoaderCircle, Play, Sparkles } from "lucide-react";

import styles from "./voting-panel.module.css";

export function RoundControls({
  active,
  disabled,
  isHost,
  cooldown,
  pending,
  onStart,
  onReveal,
}: Readonly<{
  active: boolean;
  disabled: boolean;
  isHost: boolean;
  cooldown: number;
  pending: boolean;
  onStart: () => void;
  onReveal: () => void;
}>) {
  return (
    <section className={styles.controls} aria-label="Estimation controls">
      <Button
        type="button"
        variant={active ? "outline" : "default"}
        className={active ? styles.reveal : styles.start}
        disabled={disabled || pending || (active ? !isHost : cooldown > 0)}
        onClick={active ? onReveal : onStart}
      >
        {pending ? (
          <LoaderCircle
            aria-hidden="true"
            className="motion-safe:animate-spin"
          />
        ) : active ? (
          <Eye aria-hidden="true" />
        ) : (
          <Play aria-hidden="true" />
        )}
        {active
          ? "Reveal estimates"
          : cooldown > 0
            ? `Start estimation (${cooldown}s)`
            : "Start estimation"}
        {!active && (
          <Sparkles aria-hidden="true" className="text-[var(--poker-gold)]" />
        )}
      </Button>

      <p
        className="text-center text-xs text-muted-foreground"
        style={{ visibility: active && !isHost ? "visible" : "hidden" }}
      >
        The host reveals the estimates.
      </p>
    </section>
  );
}

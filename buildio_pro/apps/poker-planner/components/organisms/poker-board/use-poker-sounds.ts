"use client";

import React from "react";

const MUTE_KEY = "poker-planner-sounds-muted";

export function usePokerSounds() {
  const [muted, setMuted] = React.useState(false);
  const context = React.useRef<AudioContext | null>(null);
  const memeAudio = React.useRef<HTMLAudioElement | null>(null);
  const timers = React.useRef<number[]>([]);
  const oscillators = React.useRef<AudioScheduledSourceNode[]>([]);

  React.useEffect(() => {
    try {
      setMuted(window.localStorage.getItem(MUTE_KEY) === "true");
    } catch {
      setMuted(false);
    }
    return () => {
      timers.current.forEach(window.clearTimeout);
      oscillators.current.forEach((oscillator) => oscillator.stop());
      context.current?.close();
      context.current = null;
      memeAudio.current?.pause();
      if (memeAudio.current) memeAudio.current.currentTime = 0;
    };
  }, []);

  const unlock = React.useCallback(() => {
    if (!context.current && "AudioContext" in window)
      context.current = new AudioContext();
    if (!context.current) return;
    if (context.current.state === "suspended")
      void context.current.resume().catch(() => {});
  }, []);

  React.useEffect(() => {
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [unlock]);

  const toggleMuted = React.useCallback(() => {
    const next = !muted;
    setMuted(next);
    try {
      window.localStorage.setItem(MUTE_KEY, String(next));
    } catch {
      /* Audio still works for this session. */
    }
    if (!next) unlock();
    else {
      timers.current.forEach(window.clearTimeout);
      timers.current = [];
      oscillators.current.forEach((oscillator) => oscillator.stop());
      oscillators.current = [];
      memeAudio.current?.pause();
      if (memeAudio.current) memeAudio.current.currentTime = 0;
    }
  }, [muted, unlock]);

  const tone = React.useCallback(
    (frequency: number, duration: number, type: OscillatorType = "sine") => {
      if (muted || !context.current || context.current.state !== "running")
        return;
      const oscillator = context.current.createOscillator();
      const gain = context.current.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(
        frequency,
        context.current.currentTime,
      );
      gain.gain.setValueAtTime(0.0001, context.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.22,
        context.current.currentTime + 0.015,
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        context.current.currentTime + duration,
      );
      oscillator.connect(gain).connect(context.current.destination);
      oscillator.start();
      oscillator.stop(context.current.currentTime + duration);
      oscillators.current.push(oscillator);
      oscillator.onended = () => {
        oscillators.current = oscillators.current.filter(
          (item) => item !== oscillator,
        );
      };
    },
    [muted],
  );

  const playPop = React.useCallback(() => tone(180, 0.09, "triangle"), [tone]);
  const playBeep = React.useCallback(() => tone(740, 0.18, "square"), [tone]);
  const playRoundPops = React.useCallback(() => {
    for (let i = 0; i < 8; i++) {
      const timer = window.setTimeout(() => {
        timers.current = timers.current.filter((item) => item !== timer);
        playPop();
      }, i * 90);
      timers.current.push(timer);
    }
  }, [playPop]);
  const playDrumroll = React.useCallback(() => {
    for (let i = 0; i < 12; i++) {
      const timer = window.setTimeout(() => {
        timers.current = timers.current.filter((item) => item !== timer);
        const audio = context.current;
        if (muted || !audio || audio.state !== "running") return;
        const length = Math.floor(audio.sampleRate * 0.06);
        const buffer = audio.createBuffer(1, length, audio.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let sample = 0; sample < length; sample++) {
          samples[sample] = (Math.random() * 2 - 1) * (1 - sample / length);
        }
        const source = audio.createBufferSource();
        const filter = audio.createBiquadFilter();
        const gain = audio.createGain();
        source.buffer = buffer;
        filter.type = "lowpass";
        filter.frequency.value = 260;
        gain.gain.setValueAtTime(0.0001, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.5, audio.currentTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          audio.currentTime + 0.06,
        );
        source.connect(filter).connect(gain).connect(audio.destination);
        source.start();
        oscillators.current.push(source);
        source.onended = () => {
          oscillators.current = oscillators.current.filter(
            (item) => item !== source,
          );
        };
      }, i * 70);
      timers.current.push(timer);
    }
  }, [muted]);
  const playAllVoted = React.useCallback(() => {
    if (muted) return;
    if (!memeAudio.current) {
      memeAudio.current = new Audio("/sounds/oh-my-god-wow.mp3");
      memeAudio.current.preload = "none";
    }
    memeAudio.current.currentTime = 0;
    void memeAudio.current.play().catch(() => {
      // Browsers can block audio triggered by a remote Convex update.
    });
  }, [muted]);
  return {
    muted,
    toggleMuted,
    unlock,
    playPop,
    playBeep,
    playRoundPops,
    playDrumroll,
    playAllVoted,
  };
}

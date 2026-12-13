"use client";

import { Room, RoomEvent, Track } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";

import { listeningVolume } from "@/lib/proximity";
import type { Colleague } from "@/lib/types";

type VoiceCredentials = { token: string; url: string; identity: string };
type Options = {
  self: Colleague;
  colleagues: Colleague[];
  getToken?: () => Promise<VoiceCredentials>;
};

export function useOfficeVoice({ self, colleagues, getToken }: Options) {
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [muted, setMuted] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const roomRef = useRef<Room | null>(null);
  const audioRef = useRef(new Map<string, HTMLMediaElement>());
  const generation = useRef(0);
  const latest = useRef({ self, colleagues });
  latest.current = { self, colleagues };

  const updateSubscriptions = useCallback(() => {
    const room = roomRef.current;
    if (!room) return;
    const { self: current, colleagues: people } = latest.current;
    for (const participant of room.remoteParticipants.values()) {
      const person = people.find((p) => p.id === participant.identity);
      const volume = listeningVolume(current, person);
      const audible = volume > 0;
      for (const publication of participant.audioTrackPublications.values()) {
        if (publication.isSubscribed !== audible)
          publication.setSubscribed(audible);
        const element = audioRef.current.get(publication.trackSid);
        if (element) element.volume = volume;
      }
    }
  }, []);

  const clearAudio = useCallback(() => {
    for (const element of audioRef.current.values()) {
      element.pause();
      element.srcObject = null;
      element.remove();
    }
    audioRef.current.clear();
  }, []);

  const disconnect = useCallback(() => {
    generation.current++;
    const room = roomRef.current;
    roomRef.current = null;
    if (room) void room.disconnect();
    clearAudio();
    setConnected(false);
    setConnecting(false);
    setMuted(true);
  }, [clearAudio]);

  useEffect(() => {
    updateSubscriptions();
  }, [self, colleagues, updateSubscriptions]);
  useEffect(
    () => () => {
      generation.current++;
      const room = roomRef.current;
      roomRef.current = null;
      if (room) void room.disconnect();
      clearAudio();
    },
    [clearAudio],
  );

  async function connect() {
    if (!getToken || roomRef.current) return;
    const attempt = ++generation.current;
    setConnecting(true);
    setError(null);
    const room = new Room({ adaptiveStream: true, dynacast: true });
    roomRef.current = room;
    room.on(RoomEvent.TrackPublished, updateSubscriptions);
    room.on(RoomEvent.ParticipantConnected, updateSubscriptions);
    room.on(RoomEvent.Reconnected, updateSubscriptions);
    room.on(RoomEvent.TrackSubscribed, (track, publication) => {
      if (roomRef.current !== room) return;
      if (track.kind !== Track.Kind.Audio) return;
      const element = track.attach();
      element.hidden = true;
      element.volume = 0;
      document.body.appendChild(element);
      audioRef.current.set(publication.trackSid, element);
      updateSubscriptions();
      void element
        .play()
        .catch(() =>
          setError("Audio playback is blocked. Use Resume audio to listen."),
        );
    });
    room.on(RoomEvent.TrackUnsubscribed, (track, publication) => {
      for (const element of track.detach()) element.remove();
      audioRef.current.delete(publication.trackSid);
    });
    room.on(RoomEvent.Disconnected, () => {
      if (roomRef.current !== room) return;
      roomRef.current = null;
      clearAudio();
      setConnected(false);
      setConnecting(false);
      setMuted(true);
    });
    try {
      const credentials = await getToken();
      if (attempt !== generation.current) return;
      await room.connect(credentials.url, credentials.token, {
        autoSubscribe: false,
      });
      if (attempt !== generation.current) {
        await room.disconnect();
        return;
      }
      await room.localParticipant.setMicrophoneEnabled(true);
      if (attempt !== generation.current) {
        await room.disconnect();
        return;
      }
      await room.startAudio();
      setConnected(true);
      setMuted(false);
      updateSubscriptions();
    } catch {
      if (attempt !== generation.current) return;
      disconnect();
      setError(
        "Couldn't join voice. Check microphone permission and the office's LiveKit setup, then try again.",
      );
    } finally {
      if (attempt === generation.current) setConnecting(false);
    }
  }

  async function toggleMute() {
    const room = roomRef.current;
    if (!room || !connected) return;
    try {
      await room.localParticipant.setMicrophoneEnabled(muted);
      setMuted(!muted);
    } catch {
      setError("Couldn't change your microphone. Check browser permissions.");
    }
  }

  async function resumeAudio() {
    try {
      await roomRef.current?.startAudio();
      setError(null);
    } catch {
      setError("Audio playback is still blocked. Check browser permissions.");
    }
  }

  return {
    connected,
    connecting,
    muted,
    error,
    connect,
    disconnect,
    toggleMute,
    resumeAudio,
  };
}

"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { useEffect, useRef, useState } from "react";

type VoiceOption = SpeechSynthesisVoice;

export default function HousieVoiceControls({
  number,
}: {
  number: number | undefined;
}) {
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<VoiceOption | null>(null);
  const [speechAvailable, setSpeechAvailable] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const previousNumber = useRef(number);

  useEffect(() => {
    let speech: SpeechSynthesis;
    try {
      speech = window.speechSynthesis;
      if (!speech || typeof SpeechSynthesisUtterance !== "function") return;
    } catch {
      return;
    }

    const loadVoices = () => {
      let availableVoices: VoiceOption[];
      try {
        availableVoices = speech.getVoices();
      } catch {
        return;
      }
      setVoices(availableVoices);
      setSelectedVoice(
        (previous) =>
          availableVoices.find(
            (voice) => voice.voiceURI === previous?.voiceURI,
          ) ??
          availableVoices.find((voice) =>
            voice.lang.toLowerCase().includes("en-in"),
          ) ??
          availableVoices[0] ??
          null,
      );
    };

    loadVoices();
    setSpeechAvailable(true);
    speech.addEventListener("voiceschanged", loadVoices);
    return () => {
      speech.removeEventListener("voiceschanged", loadVoices);
      try {
        speech.cancel();
      } catch {
        // Speech can fail independently of number drawing.
      }
    };
  }, []);

  useEffect(() => {
    if (number === undefined) {
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Speech can fail independently of number drawing.
      }
    } else if (
      previousNumber.current !== number &&
      speechAvailable &&
      voiceEnabled
    ) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(`Number ${number}`);
        utterance.rate = 0.9;
        utterance.voice = selectedVoice;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Keep the game usable if speech fails at runtime.
      }
    }
    previousNumber.current = number;
  }, [number, selectedVoice, speechAvailable, voiceEnabled]);

  return (
    <>
      <div className="flex max-w-full flex-wrap items-center justify-center gap-3">
        <Select
          value={selectedVoice?.voiceURI ?? ""}
          onValueChange={(value) =>
            setSelectedVoice(
              voices.find((voice) => voice.voiceURI === value) ?? null,
            )
          }
          disabled={!speechAvailable || voices.length === 0}
        >
          <SelectTrigger className="w-72 max-w-full">
            <SelectValue
              placeholder={
                speechAvailable ? "Select a voice" : "Voice unavailable"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {voices.map((voice) => (
              <SelectItem key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name} ({voice.lang})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          onClick={() => {
            if (voiceEnabled) {
              try {
                window.speechSynthesis?.cancel();
              } catch {
                // Speech can fail independently of number drawing.
              }
            }
            setVoiceEnabled(!voiceEnabled);
          }}
          disabled={!speechAvailable}
          aria-pressed={speechAvailable ? voiceEnabled : undefined}
          aria-label="Voice announcements"
        >
          Voice {speechAvailable && voiceEnabled ? "on" : "off"}
        </Button>
      </div>
      {!speechAvailable && (
        <p className="text-sm text-muted-foreground">
          Voice announcements are unavailable; numbers will still be drawn
          silently.
        </p>
      )}
    </>
  );
}

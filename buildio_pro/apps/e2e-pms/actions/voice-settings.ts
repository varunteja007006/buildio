"use server";

import { getSession } from "@/lib/session";
import { getVoiceModelOptions } from "@/lib/voice-model-catalog";
import { parseVoiceSettings } from "@/lib/voice-settings";
import { writeVoiceSettings } from "@/lib/voice-settings-cookie";

export async function saveVoiceSettings(input: unknown): Promise<boolean> {
  const session = await getSession();
  const settings = parseVoiceSettings(input);
  if (!session || !settings) return false;

  const { options } = await getVoiceModelOptions();
  for (const operation of ["transcription", "command"] as const) {
    if (
      !options[operation].some(
        ({ value, disabled }) => !disabled && value === settings[operation],
      )
    )
      return false;
  }

  await writeVoiceSettings(session.user.id, settings);
  return true;
}

/**
 * Unique Deep dive essays for the Spirit first slice.
 * Official #207 composed paragraphs stay in chartLiteracyCopy for every other catalog Cross.
 * Do not move this copy into en.ts or nl.ts.
 */
import type { DisplayLocale } from "@/lib/hdCore";
import spirit559 from "./deepDiveCrossEssays/left-55-59_9-16.json";
import spirit5955 from "./deepDiveCrossEssays/left-59-55_16-9.json";

type EssayVoice = {
  title: string;
  paragraphs: string[];
};

type EssayFile = {
  key: string;
  voices: Record<"en_you" | "en_other" | "nl_you" | "nl_other" | "es_you" | "es_other", EssayVoice>;
};

const VOICE_KEYS = ["en_you", "en_other", "nl_you", "nl_other", "es_you", "es_other"] as const;

export const DEEP_DIVE_INCARNATION_CROSS_ESSAY_KEYS = [
  "left:55/59|9/16",
  "left:59/55|16/9",
] as const;

const FILES: EssayFile[] = [spirit559 as EssayFile, spirit5955 as EssayFile];

for (let index = 0; index < FILES.length; index += 1) {
  const row = FILES[index];
  const key = DEEP_DIVE_INCARNATION_CROSS_ESSAY_KEYS[index];
  if (row.key !== key) {
    throw new Error(`Deep dive essay file key mismatch for ${key}`);
  }
  for (const voiceKey of VOICE_KEYS) {
    const voice = row.voices[voiceKey];
    if (!voice?.title || !Array.isArray(voice.paragraphs) || voice.paragraphs.length < 2) {
      throw new Error(`Missing Deep dive essay voice ${voiceKey} for ${key}`);
    }
  }
}

const BY_KEY = new Map(FILES.map((row) => [row.key, row]));

export type DeepDiveIncarnationCrossEssay = {
  title: string;
  paragraphs: string[];
};

/** Slice keys return the unique four-voice essay. Any other catalog key returns null. */
export function deepDiveIncarnationCrossEssay(
  key: string,
  locale: DisplayLocale,
  personName?: string,
): DeepDiveIncarnationCrossEssay | null {
  const row = BY_KEY.get(key);
  if (!row) return null;
  const voice = row.voices[`${locale}_${personName ? "other" : "you"}`];
  if (!voice?.title || !Array.isArray(voice.paragraphs) || voice.paragraphs.length < 2) {
    throw new Error(`Missing Deep dive essay voice for ${key}`);
  }
  const fill = (text: string) => (personName ? text.replaceAll("{name}", () => personName) : text);
  return {
    title: fill(voice.title),
    paragraphs: voice.paragraphs.map(fill),
  };
}

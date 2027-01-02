/**
 * Shared Deep dive essays for the four Incarnation Cross quarters.
 * The quarter comes from the Personality Sun gate only, never from the Cross name.
 * Official #211 Spirit essays stay in deepDiveIncarnationCrossPack.
 * Do not move this copy into en.ts or nl.ts.
 */
import type { CrossAngle } from "@/lib/incarnationCross";
import type { DisplayLocale } from "@/lib/hdCore";
import civilization from "./deepDiveQuarterEssays/civilization.json";
import duality from "./deepDiveQuarterEssays/duality.json";
import initiation from "./deepDiveQuarterEssays/initiation.json";
import mutation from "./deepDiveQuarterEssays/mutation.json";

/** Same sequence as backend/app/hd/mandala.py. Starts at Gate 41. */
export const MANDALA_GATE_ORDER = [
  41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3,
  27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56,
  31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50,
  28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60,
] as const;

export const QUARTER_IDS = ["initiation", "civilization", "duality", "mutation"] as const;
export type QuarterId = (typeof QUARTER_IDS)[number];

/**
 * Official 16-gate lists.
 * Quarter of Initiation, purpose fulfilled through Mind.
 * Quarter of Civilization, purpose fulfilled through Form.
 * Quarter of Duality, purpose fulfilled through Bonding.
 * Quarter of Mutation, purpose fulfilled through Transformation.
 * Rotating MANDALA_GATE_ORDER to start at Gate 13 matches these four blocks.
 */
export const QUARTER_GATES: Record<QuarterId, readonly number[]> = {
  initiation: [13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3, 27, 24],
  civilization: [2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56, 31, 33],
  duality: [7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50, 28, 44],
  mutation: [1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60, 41, 19],
};

function gatesEqual(left: readonly number[], right: readonly number[]): boolean {
  return left.length === right.length && left.every((gate, index) => gate === right[index]);
}

function rotatedMandalaFromGate13(): number[] {
  const start = MANDALA_GATE_ORDER.indexOf(13);
  if (start < 0) throw new Error("MANDALA_GATE_ORDER has no Gate 13");
  return [...MANDALA_GATE_ORDER.slice(start), ...MANDALA_GATE_ORDER.slice(0, start)];
}

const rotated = rotatedMandalaFromGate13();
if (rotated.length !== 64 || new Set(rotated).size !== 64) {
  throw new Error("Rotated mandala is not the 64 gates");
}
for (let index = 0; index < QUARTER_IDS.length; index += 1) {
  const id = QUARTER_IDS[index];
  const block = rotated.slice(index * 16, index * 16 + 16);
  if (!gatesEqual(block, QUARTER_GATES[id])) {
    throw new Error(`Quarter ${id} does not match MANDALA_GATE_ORDER rotated to Gate 13`);
  }
}

const QUARTER_BY_SUN = new Map<number, QuarterId>();
for (const id of QUARTER_IDS) {
  for (const gate of QUARTER_GATES[id]) {
    if (QUARTER_BY_SUN.has(gate)) throw new Error(`Personality Sun ${gate} is in more than one quarter`);
    QUARTER_BY_SUN.set(gate, id);
  }
}
if (QUARTER_BY_SUN.size !== 64) {
  throw new Error("Quarter gate lists do not cover 64 Personality Sun gates");
}

type AngleKey = "right" | "juxtaposition" | "left";
type VoiceKey = "en_you" | "en_other" | "nl_you" | "nl_other" | "es_you" | "es_other";

type QuarterVoice = {
  title: string;
  paragraphs: string[];
  angle_closes: Record<AngleKey, string>;
};

type QuarterEssayFile = {
  quarter: QuarterId;
  personality_sun_gates: number[];
  voices: Record<VoiceKey, QuarterVoice>;
};

const VOICE_KEYS: VoiceKey[] = ["en_you", "en_other", "nl_you", "nl_other", "es_you", "es_other"];
const ANGLE_KEYS: AngleKey[] = ["right", "juxtaposition", "left"];
const ANGLE_KEY: Record<CrossAngle, AngleKey> = {
  "Right Angle": "right",
  Juxtaposition: "juxtaposition",
  "Left Angle": "left",
};

const FILES: QuarterEssayFile[] = [
  initiation as QuarterEssayFile,
  civilization as QuarterEssayFile,
  duality as QuarterEssayFile,
  mutation as QuarterEssayFile,
];

for (let index = 0; index < FILES.length; index += 1) {
  const row = FILES[index];
  const id = QUARTER_IDS[index];
  if (row.quarter !== id) throw new Error(`Deep dive quarter essay file mismatch for ${id}`);
  if (!gatesEqual(row.personality_sun_gates, QUARTER_GATES[id])) {
    throw new Error(`Deep dive quarter essay gates do not match the official list for ${id}`);
  }
  for (const voiceKey of VOICE_KEYS) {
    const voice = row.voices[voiceKey];
    if (!voice?.title || !Array.isArray(voice.paragraphs) || voice.paragraphs.length < 1) {
      throw new Error(`Missing Deep dive quarter essay voice ${voiceKey} for ${id}`);
    }
    for (const angleKey of ANGLE_KEYS) {
      if (!voice.angle_closes?.[angleKey]) {
        throw new Error(`Missing Deep dive quarter essay angle close ${angleKey} for ${id} ${voiceKey}`);
      }
    }
  }
}

const BY_QUARTER = new Map(FILES.map((row) => [row.quarter, row]));

export type DeepDiveQuarterEssay = {
  quarter: QuarterId;
  title: string;
  paragraphs: string[];
  angleClose: string;
};

/** Quarter for this Personality Sun gate. The Cross name is not an input. */
export function quarterIdForPersonalitySun(personalitySun: number): QuarterId {
  const quarter = QUARTER_BY_SUN.get(personalitySun);
  if (!quarter) throw new Error(`No Incarnation Cross quarter for Personality Sun ${personalitySun}`);
  return quarter;
}

function fillToken(text: string, token: string, value: string): string {
  return text.replaceAll(token, () => value);
}

function fillQuarterCopy(text: string, crossName: string, personName?: string): string {
  const withCross = fillToken(text, "{crossName}", crossName);
  return personName ? fillToken(withCross, "{name}", personName) : withCross;
}

/**
 * Shared quarter essay for a Personality Sun gate.
 * A missing voice throws. There is no composed-intro fallback.
 */
export function deepDiveQuarterEssay(
  personalitySun: number,
  angle: CrossAngle,
  crossName: string,
  locale: DisplayLocale,
  personName?: string,
): DeepDiveQuarterEssay {
  const quarter = quarterIdForPersonalitySun(personalitySun);
  const row = BY_QUARTER.get(quarter);
  const voiceKey = `${locale}_${personName ? "other" : "you"}` as VoiceKey;
  const voice = row?.voices[voiceKey];
  const angleKey = ANGLE_KEY[angle];
  const angleClose = angleKey ? voice?.angle_closes?.[angleKey] : undefined;
  if (!row || !voice?.title || !Array.isArray(voice.paragraphs) || voice.paragraphs.length < 1 || !angleClose) {
    throw new Error(`Missing Deep dive quarter essay voice ${voiceKey} for ${quarter}`);
  }
  return {
    quarter,
    title: fillQuarterCopy(voice.title, crossName, personName),
    paragraphs: voice.paragraphs.map((paragraph) => fillQuarterCopy(paragraph, crossName, personName)),
    angleClose: fillQuarterCopy(angleClose, crossName, personName),
  };
}

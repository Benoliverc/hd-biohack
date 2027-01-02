/** Lazy-loaded Spanish voice tables for deep-dive Chart copy (keeps ES out of the EN initial bundle). */
import { CHANNEL_COPY as CHANNEL_COPY_ES } from "@/lib/essays/hdChannelCopy.es";
import {
  DEEP_DIVE_DEFINED_CENTER_COPY,
  DEFINITION_COPY,
  channelMeaning,
  profileLearnMore,
} from "@/lib/essays/hdCopy.es";
import { DEFINED_CENTER_VOICE_ES } from "./chartVoiceDefinedCenters.es";
import { CHANNEL_FALLBACK_VOICE_ES, CHANNEL_VOICE_ES } from "./chartVoiceChannels.es";
import { DEFINITION_VOICE_ES } from "./chartVoiceDefinition.es";
import {
  PROFILE_INVALID_VOICE_ES,
  PROFILE_LINE_VOICE_ES,
  PROFILE_STITCH_VOICE_ES,
  PROFILE_VOICE_ES,
} from "./chartVoiceProfile.es";

export const CHART_VOICE_DEEP_ES = {
  CHANNEL_COPY_ES,
  DEEP_DIVE_DEFINED_CENTER_COPY,
  DEFINITION_COPY,
  channelMeaning,
  profileLearnMore,
  DEFINED_CENTER_VOICE_ES,
  CHANNEL_FALLBACK_VOICE_ES,
  CHANNEL_VOICE_ES,
  DEFINITION_VOICE_ES,
  PROFILE_INVALID_VOICE_ES,
  PROFILE_LINE_VOICE_ES,
  PROFILE_STITCH_VOICE_ES,
  PROFILE_VOICE_ES,
};

export type ChartVoiceDeepEs = typeof CHART_VOICE_DEEP_ES;

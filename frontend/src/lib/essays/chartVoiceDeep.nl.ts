/** Lazy-loaded Dutch voice tables for deep-dive Chart copy (keeps NL out of the EN initial bundle). */
import { CHANNEL_COPY as CHANNEL_COPY_NL } from "@/lib/essays/hdChannelCopy.nl";
import {
  DEEP_DIVE_DEFINED_CENTER_COPY,
  DEFINITION_COPY,
  channelMeaning,
  profileLearnMore,
} from "@/lib/essays/hdCopy.nl";
import { DEFINED_CENTER_VOICE_NL } from "./chartVoiceDefinedCenters.nl";
import { CHANNEL_FALLBACK_VOICE_NL, CHANNEL_VOICE_NL } from "./chartVoiceChannels.nl";
import { DEFINITION_VOICE_NL } from "./chartVoiceDefinition.nl";
import {
  PROFILE_INVALID_VOICE_NL,
  PROFILE_LINE_VOICE_NL,
  PROFILE_STITCH_VOICE_NL,
  PROFILE_VOICE_NL,
} from "./chartVoiceProfile.nl";

export const CHART_VOICE_DEEP_NL = {
  CHANNEL_COPY_NL,
  DEEP_DIVE_DEFINED_CENTER_COPY,
  DEFINITION_COPY,
  channelMeaning,
  profileLearnMore,
  DEFINED_CENTER_VOICE_NL,
  CHANNEL_FALLBACK_VOICE_NL,
  CHANNEL_VOICE_NL,
  DEFINITION_VOICE_NL,
  PROFILE_INVALID_VOICE_NL,
  PROFILE_LINE_VOICE_NL,
  PROFILE_STITCH_VOICE_NL,
  PROFILE_VOICE_NL,
};

export type ChartVoiceDeepNl = typeof CHART_VOICE_DEEP_NL;

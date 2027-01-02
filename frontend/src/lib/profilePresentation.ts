import {
  PROFILE_LINES,
  PROFILE_LINE_NAMES_ES,
  PROFILE_LINE_NAMES_NL,
  type DisplayLocale,
} from "@/lib/hdCore";

/** Read the legacy serialized briefs only at this presentation boundary. */
export function profilePresentation(
  profile: string,
  existingCopy = "",
  locale: DisplayLocale = "en",
) {
  const match = /^([1-6])\s*\/\s*([1-6])$/.exec(profile.trim());
  if (!match) return { value: profile, sections: [] };
  const firstNum = Number(match[1]);
  const secondNum = Number(match[2]);
  const first = PROFILE_LINES[firstNum];
  const second = PROFILE_LINES[secondNum];
  const firstName =
    locale === "es"
      ? PROFILE_LINE_NAMES_ES[firstNum] || first.name
      : locale === "nl"
        ? PROFILE_LINE_NAMES_NL[firstNum] || first.name
        : first.name;
  const secondName =
    locale === "es"
      ? PROFILE_LINE_NAMES_ES[secondNum] || second.name
      : locale === "nl"
        ? PROFILE_LINE_NAMES_NL[secondNum] || second.name
        : second.name;
  const value = `${match[1]}/${match[2]}: ${firstName} / ${secondName}`;
  const [, firstBrief, secondBrief] = existingCopy.split("\n\n");
  const stripLegacyLabel = (text: string) => text.slice(text.indexOf(": ") + 2);
  const sections = firstBrief && secondBrief
    ? [
        { name: firstName, brief: stripLegacyLabel(firstBrief) },
        { name: secondName, brief: stripLegacyLabel(secondBrief) },
      ]
    : [];
  return { value, sections };
}

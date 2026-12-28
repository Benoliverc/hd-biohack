import type { MessageKey } from "@/lib/i18n/messages";

export type DailyNoteMeta = {
  plainKey: MessageKey;
  captionKey: MessageKey;
  linkKey: MessageKey;
  href: string;
};

const FALLBACK_META: DailyNoteMeta = {
  plainKey: "today.lower.plain.fact.10",
  captionKey: "today.lower.noteCaption.centers",
  linkKey: "today.lower.seeOnChart",
  href: "/profile",
};

/** Maps every daily HD fact & sky-literacy key to its plain-words flip explanation and target link. */
export const DAILY_NOTE_META_BY_KEY: Partial<Record<MessageKey, DailyNoteMeta>> = {
  "today.fact.0": {
    plainKey: "today.lower.plain.fact.0",
    captionKey: "today.lower.noteCaption.type",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.1": {
    plainKey: "today.lower.plain.fact.1",
    captionKey: "today.lower.noteCaption.authority",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.2": {
    plainKey: "today.lower.plain.fact.2",
    captionKey: "today.lower.noteCaption.centers",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.3": {
    plainKey: "today.lower.plain.fact.3",
    captionKey: "today.lower.noteCaption.channels",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.4": {
    plainKey: "today.lower.plain.fact.4",
    captionKey: "today.lower.noteCaption.channels",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.5": {
    plainKey: "today.lower.plain.fact.5",
    captionKey: "today.lower.noteCaption.sky",
    linkKey: "today.lower.seeOnChart",
    href: "/profile?layer=sky",
  },
  "today.fact.6": {
    plainKey: "today.lower.plain.fact.6",
    captionKey: "today.lower.noteCaption.type",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.7": {
    plainKey: "today.lower.plain.fact.7",
    captionKey: "today.lower.noteCaption.type",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.8": {
    plainKey: "today.lower.plain.fact.8",
    captionKey: "today.lower.noteCaption.profile",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.9": {
    plainKey: "today.lower.plain.fact.9",
    captionKey: "today.lower.noteCaption.centers",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.10": FALLBACK_META,
  "today.fact.11": {
    plainKey: "today.lower.plain.fact.11",
    captionKey: "today.lower.noteCaption.soul",
    linkKey: "today.lower.openSoul",
    href: "/soul",
  },
  "today.skyFact.moon": {
    plainKey: "today.lower.plain.sky.moon",
    captionKey: "today.lower.noteCaption.sky",
    linkKey: "today.lower.seeOnChart",
    href: "/profile?layer=sky",
  },
  "today.skyFact.sun": {
    plainKey: "today.lower.plain.sky.sun",
    captionKey: "today.lower.noteCaption.sky",
    linkKey: "today.lower.seeOnChart",
    href: "/profile?layer=sky",
  },
  "today.skyFact.hanging_pressure": {
    plainKey: "today.lower.plain.sky.hanging_pressure",
    captionKey: "today.lower.noteCaption.sky",
    linkKey: "today.lower.seeOnChart",
    href: "/profile?layer=sky",
  },
  "today.skyFact.bridge": {
    plainKey: "today.lower.plain.sky.bridge",
    captionKey: "today.lower.noteCaption.sky",
    linkKey: "today.lower.seeOnChart",
    href: "/profile?layer=sky",
  },
  "today.skyFact.newly_defined": {
    plainKey: "today.lower.plain.sky.newly_defined",
    captionKey: "today.lower.noteCaption.sky",
    linkKey: "today.lower.seeOnChart",
    href: "/profile?layer=sky",
  },
};

export function dailyNoteMetaForKey(factKey: MessageKey): DailyNoteMeta {
  return DAILY_NOTE_META_BY_KEY[factKey] ?? FALLBACK_META;
}

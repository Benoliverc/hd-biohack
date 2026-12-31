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

/** Maps every daily HD fact (42) & sky-literacy key (5) to its plain-words flip explanation and target link. */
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
  "today.fact.12": {
    plainKey: "today.note.plain.fact.12",
    captionKey: "today.lower.noteCaption.type",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.13": {
    plainKey: "today.note.plain.fact.13",
    captionKey: "today.lower.noteCaption.type",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.14": {
    plainKey: "today.note.plain.fact.14",
    captionKey: "today.lower.noteCaption.channels",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.15": {
    plainKey: "today.note.plain.fact.15",
    captionKey: "today.note.caption.protocols",
    linkKey: "today.lower.kitCtaShort",
    href: "/biohack",
  },
  "today.fact.16": {
    plainKey: "today.note.plain.fact.16",
    captionKey: "today.lower.noteCaption.authority",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.17": {
    plainKey: "today.note.plain.fact.17",
    captionKey: "today.lower.noteCaption.authority",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.18": {
    plainKey: "today.note.plain.fact.18",
    captionKey: "today.lower.noteCaption.authority",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.19": {
    plainKey: "today.note.plain.fact.19",
    captionKey: "today.lower.noteCaption.authority",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.20": {
    plainKey: "today.note.plain.fact.20",
    captionKey: "today.note.caption.definition",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.21": {
    plainKey: "today.note.plain.fact.21",
    captionKey: "today.note.caption.definition",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.22": {
    plainKey: "today.note.plain.fact.22",
    captionKey: "today.lower.noteCaption.centers",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.23": {
    plainKey: "today.note.plain.fact.23",
    captionKey: "today.lower.noteCaption.centers",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.24": {
    plainKey: "today.note.plain.fact.24",
    captionKey: "today.lower.noteCaption.centers",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.25": {
    plainKey: "today.note.plain.fact.25",
    captionKey: "today.lower.noteCaption.centers",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.26": {
    plainKey: "today.note.plain.fact.26",
    captionKey: "today.lower.noteCaption.centers",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.27": {
    plainKey: "today.note.plain.fact.27",
    captionKey: "today.lower.noteCaption.centers",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.28": {
    plainKey: "today.note.plain.fact.28",
    captionKey: "today.note.caption.arrows",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.29": {
    plainKey: "today.note.plain.fact.29",
    captionKey: "today.note.caption.arrows",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.30": {
    plainKey: "today.note.plain.fact.30",
    captionKey: "today.note.caption.arrows",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.31": {
    plainKey: "today.note.plain.fact.31",
    captionKey: "today.note.caption.arrows",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.32": {
    plainKey: "today.note.plain.fact.32",
    captionKey: "today.note.caption.cross",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.33": {
    plainKey: "today.note.plain.fact.33",
    captionKey: "today.lower.noteCaption.profile",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.34": {
    plainKey: "today.note.plain.fact.34",
    captionKey: "today.lower.noteCaption.profile",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.35": {
    plainKey: "today.note.plain.fact.35",
    captionKey: "today.lower.noteCaption.profile",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.36": {
    plainKey: "today.note.plain.fact.36",
    captionKey: "today.note.caption.mind",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.37": {
    plainKey: "today.note.plain.fact.37",
    captionKey: "today.lower.noteCaption.soul",
    linkKey: "today.lower.openSoul",
    href: "/soul",
  },
  "today.fact.38": {
    plainKey: "today.note.plain.fact.38",
    captionKey: "today.lower.noteCaption.soul",
    linkKey: "today.lower.openSoul",
    href: "/soul",
  },
  "today.fact.39": {
    plainKey: "today.note.plain.fact.39",
    captionKey: "today.lower.noteCaption.soul",
    linkKey: "today.lower.openSoul",
    href: "/soul",
  },
  "today.fact.40": {
    plainKey: "today.note.plain.fact.40",
    captionKey: "today.lower.noteCaption.centers",
    linkKey: "today.lower.seeOnChart",
    href: "/profile",
  },
  "today.fact.41": {
    plainKey: "today.note.plain.fact.41",
    captionKey: "today.note.caption.protocols",
    linkKey: "today.lower.kitCtaShort",
    href: "/biohack",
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

import { createElement, type ComponentType } from "react";
import type { ShareBaselineCardProps } from "@/components/share/ShareBaselineCard";
import { I18nLocaleRoot, readDocumentLocale, type Locale } from "@/lib/i18n";
import { SHARE_SIZES, type ShareAspect } from "./palette";
import { shareCardImage } from "./shareCardImage";

type ShareCardComponent = ComponentType<ShareBaselineCardProps>;

let loadedShareCard: ShareCardComponent | null = null;

function shareCardComponent(): ShareCardComponent {
  if (loadedShareCard) return loadedShareCard;
  // tsx share asserts render the card synchronously. Next client builds set
  // NODE_ENV and drop this require; the share click loads the card instead.
  if (process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "development") {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("../../components/share/ShareBaselineCard") as {
      ShareBaselineCard: ShareCardComponent;
    };
    loadedShareCard = mod.ShareBaselineCard;
    return loadedShareCard;
  }
  throw new Error("Share card is not loaded");
}

/** Local yyyyMMddHHmmss so each export filename is unique. */
export function exportStamp(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}`;
}

export function buildShareCardElement(
  props: ShareBaselineCardProps,
  locale: Locale = readDocumentLocale(),
) {
  const ShareBaselineCard = shareCardComponent();
  return createElement(
    I18nLocaleRoot,
    { locale },
    createElement(ShareBaselineCard, props),
  );
}

export async function captureAndShareBaseline(
  props: ShareBaselineCardProps,
  opts?: { title?: string; filenameStem?: string }
): Promise<"shared" | "downloaded" | "clipboard"> {
  const cardPromise = loadedShareCard
    ? Promise.resolve(null)
    : import("@/components/share/ShareBaselineCard");
  const rasterPromise = import("./rasterizeCard");
  const [cardMod, rasterMod] = await Promise.all([cardPromise, rasterPromise]);
  if (cardMod) loadedShareCard = cardMod.ShareBaselineCard;

  const aspect: ShareAspect = props.aspect;
  const size = SHARE_SIZES[aspect];
  const element = buildShareCardElement(props);
  const blob = await rasterMod.rasterizeOffscreenCard(element, size);

  const stem =
    opts?.filenameStem ||
    (props.variant === "natal" ? "baseline-natal" : "baseline-today");
  const paperPart =
    props.paper && props.paper !== "linen" ? `-${props.paper}` : "";
  const filename = `${stem}${paperPart}-${aspect}-${size.w}x${size.h}-${exportStamp()}.png`;
  const title =
    opts?.title ||
    props.kicker ||
    (props.variant === "natal" ? opts?.filenameStem || "baseline-natal" : "baseline-today");

  // Privacy: never put chart IDs, emails, or kit contents in share text.
  return shareCardImage(blob, filename, title);
}

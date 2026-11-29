import { createElement } from "react";
import {
  ShareBaselineCard,
  type ShareBaselineCardProps,
} from "@/components/share/ShareBaselineCard";
import { I18nLocaleRoot, readDocumentLocale, type Locale } from "@/lib/i18n";
import { SHARE_SIZES, type ShareAspect } from "./palette";
import { rasterizeOffscreenCard } from "./rasterizeCard";
import { shareCardImage } from "./shareCardImage";

/** Local yyyyMMddHHmmss so each export filename is unique. */
export function exportStamp(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}`;
}

export function buildShareCardElement(
  props: ShareBaselineCardProps,
  locale: Locale = readDocumentLocale(),
) {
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
  const aspect: ShareAspect = props.aspect;
  const size = SHARE_SIZES[aspect];
  const element = buildShareCardElement(props);
  const blob = await rasterizeOffscreenCard(element, size);

  const stem =
    opts?.filenameStem ||
    (props.variant === "natal" ? "baseline-natal" : "baseline-today");
  const filename = `${stem}-${aspect}-${size.w}x${size.h}-${exportStamp()}.png`;
  const title =
    opts?.title ||
    props.kicker ||
    (props.variant === "natal" ? opts?.filenameStem || "baseline-natal" : "baseline-today");

  // Privacy: never put chart IDs, emails, or kit contents in share text.
  return shareCardImage(blob, filename, title);
}

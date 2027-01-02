/**
 * Single share adapter for Baseline share cards.
 *
 * Uses native `@capacitor/share` + `@capacitor/filesystem` on iOS/Android
 * WebViews (where `<a download>` on `blob:` URLs silently does nothing).
 */
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error("Failed to read image blob"));
    reader.readAsDataURL(blob);
  });
}

export async function shareCardImage(
  blob: Blob,
  filename: string,
  title?: string
): Promise<"shared" | "downloaded" | "clipboard"> {
  if (Capacitor.isNativePlatform()) {
    const base64 = await blobToBase64(blob);
    const written = await Filesystem.writeFile({
      path: filename,
      data: base64,
      directory: Directory.Cache,
    });
    try {
      await Share.share({
        title: title || "Baseline",
        text: title || "Baseline",
        url: written.uri,
        dialogTitle: title || "Share Baseline",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      if (
        (err instanceof DOMException && err.name === "AbortError") ||
        msg.includes("share canceled") ||
        msg.includes("canceled") ||
        msg.includes("cancelled")
      ) {
        throw new DOMException("Share canceled", "AbortError");
      }
      throw err;
    }
    return "shared";
  }

  const file = new File([blob], filename, {
    type: blob.type || "image/png",
    lastModified: Date.now(),
  });

  const nav = typeof navigator !== "undefined" ? navigator : undefined;
  const canShareFiles =
    typeof nav?.canShare === "function" &&
    (() => {
      try {
        return nav.canShare!({ files: [file] });
      } catch {
        return false;
      }
    })();

  if (canShareFiles && typeof nav?.share === "function") {
    try {
      await nav.share({
        files: [file],
        title: title || "Baseline",
        text: title || "Baseline",
      });
      return "shared";
    } catch (err) {
      // User cancel — don't fall through to a surprise download.
      if (err instanceof DOMException && err.name === "AbortError") {
        throw err;
      }
      // Share failed for another reason — fall back to download.
    }
  }

  // Optional clipboard (best-effort; many browsers require secure context + gesture).
  try {
    if (
      nav?.clipboard &&
      typeof ClipboardItem !== "undefined" &&
      typeof nav.clipboard.write === "function"
    ) {
      await nav.clipboard.write([
        new ClipboardItem({ [file.type || "image/png"]: blob }),
      ]);
      // Still download so the user has a file — clipboard alone is invisible.
    }
  } catch {
    /* ignore clipboard failures */
  }

  downloadBlob(blob, filename);
  return "downloaded";
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Delay revoke so Safari can start the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 2_000);
}

import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

export type HapticKind = "light" | "medium" | "heavy" | "selection";

/**
 * Safe haptic feedback helper.
 * Completely no-op on web; triggers native Capacitor Haptics on iOS/Android.
 */
export async function triggerHaptic(kind: HapticKind = "light"): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (kind === "selection") {
      await Haptics.selectionChanged();
      return;
    }
    const style =
      kind === "heavy"
        ? ImpactStyle.Heavy
        : kind === "medium"
          ? ImpactStyle.Medium
          : ImpactStyle.Light;
    await Haptics.impact({ style });
  } catch {
    /* ignore unsupported devices or cancelled haptics */
  }
}

export async function triggerNotificationHaptic(
  kind: "success" | "warning" | "error" = "warning"
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const type =
      kind === "success"
        ? NotificationType.Success
        : kind === "error"
          ? NotificationType.Error
          : NotificationType.Warning;
    await Haptics.notification({ type });
  } catch {
    /* ignore */
  }
}

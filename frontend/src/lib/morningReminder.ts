/**
 * Opt-in morning Move reminder for the Capacitor Android and iOS apps.
 * No-op on the web: no permission prompt and no schedule unless the user
 * turns the reminder on inside the native app.
 */
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Preferences } from "@capacitor/preferences";
import { messages as en } from "./i18n/messages/en";
import { resolveLocale } from "./i18n/types";
import type { DisplayLocale } from "./hdCore";
import { readSessionToken } from "./session";

export const MORNING_REMINDER_ID = 800;
export const MORNING_REMINDER_HOUR = 8;
export const MORNING_REMINDER_MINUTE = 0;
export const MORNING_REMINDER_ROUTE = "/transits";
export const MORNING_REMINDER_PREF_KEY = "hd-biohack:morning-reminder";
export const MORNING_REMINDER_ICON = "ic_stat_baseline";
export const MORNING_REMINDER_ICON_COLOR = "#3a5642";

export type MorningReminderPermission = "prompt" | "granted" | "denied";

export type MorningReminderUi = {
  preferenceOn: boolean;
  permission: MorningReminderPermission;
};

export type MorningReminderSyncPlan = "skip" | "cancel" | "schedule";

/**
 * Daily local schedule at 08:00 on the device clock.
 * `on` is the plugin calendar trigger (Android Calendar, iOS UNCalendarNotificationTrigger).
 * allowWhileIdle asks Android to deliver during Doze with an inexact alarm.
 * It does not request the exact alarm permission.
 */
export function morningReminderSchedule(): {
  on: { hour: number; minute: number };
  allowWhileIdle: true;
} {
  return {
    on: {
      hour: MORNING_REMINDER_HOUR,
      minute: MORNING_REMINDER_MINUTE,
    },
    allowWhileIdle: true,
  };
}

export function normalizeMorningReminderPermission(
  display: string | null | undefined
): MorningReminderPermission {
  if (display === "granted") return "granted";
  if (display === "denied") return "denied";
  return "prompt";
}

/** The switch is on only when the person opted in and the OS still allows notifications. */
export function morningReminderToggleOn(
  preferenceOn: boolean,
  permission: MorningReminderPermission
): boolean {
  return preferenceOn && permission === "granted";
}

export function morningReminderShowsDenied(permission: MorningReminderPermission): boolean {
  return permission === "denied";
}

export function planMorningReminderSync(input: {
  native: boolean;
  preferenceOn: boolean;
  signedIn: boolean;
  permission: MorningReminderPermission;
}): MorningReminderSyncPlan {
  if (!input.native) return "skip";
  if (!input.preferenceOn || !input.signedIn || input.permission !== "granted") return "cancel";
  return "schedule";
}

export function planMorningReminderEnable(permission: MorningReminderPermission): {
  preferenceOn: boolean;
  schedule: boolean;
} {
  if (permission === "granted") return { preferenceOn: true, schedule: true };
  return { preferenceOn: false, schedule: false };
}

export function shouldOpenTodayFromReminderAction(action: {
  actionId?: string | null;
  notificationId?: number | null;
}): boolean {
  if (action.actionId === "dismiss") return false;
  return action.notificationId === MORNING_REMINDER_ID;
}

function reminderLocale(explicit?: string | null): DisplayLocale {
  const candidate =
    explicit != null && String(explicit).trim() !== ""
      ? String(explicit).trim()
      : typeof document !== "undefined" && document.documentElement.lang
        ? document.documentElement.lang
        : "";
  if (candidate.toLowerCase().startsWith("es")) return "es";
  return resolveLocale(candidate || "en");
}

async function notificationCopy(locale: DisplayLocale): Promise<{ title: string; body: string }> {
  const title = en["settings.morningReminderNotificationTitle"];
  const body = en["settings.morningReminderNotificationBody"];
  if (locale === "nl") {
    const nl = (await import("./i18n/messages/nl")).messages;
    return {
      title: nl["settings.morningReminderNotificationTitle"] || title,
      body: nl["settings.morningReminderNotificationBody"] || body,
    };
  }
  if (locale === "es") {
    const es = (await import("./i18n/messages/es")).messages;
    return {
      title: es["settings.morningReminderNotificationTitle"] || title,
      body: es["settings.morningReminderNotificationBody"] || body,
    };
  }
  return { title, body };
}

async function readPreference(): Promise<boolean> {
  try {
    const { value } = await Preferences.get({ key: MORNING_REMINDER_PREF_KEY });
    return value === "on";
  } catch {
    return false;
  }
}

async function writePreference(on: boolean): Promise<void> {
  try {
    if (on) {
      await Preferences.set({ key: MORNING_REMINDER_PREF_KEY, value: "on" });
    } else {
      await Preferences.remove({ key: MORNING_REMINDER_PREF_KEY });
    }
  } catch {
    /* ignore native storage errors */
  }
}

async function cancelPending(): Promise<void> {
  try {
    await LocalNotifications.cancel({ notifications: [{ id: MORNING_REMINDER_ID }] });
  } catch {
    /* ignore */
  }
}

async function scheduleDaily(locale: DisplayLocale): Promise<void> {
  const copy = await notificationCopy(locale);
  await cancelPending();
  await LocalNotifications.schedule({
    notifications: [
      {
        id: MORNING_REMINDER_ID,
        title: copy.title,
        body: copy.body,
        schedule: morningReminderSchedule(),
        extra: { route: MORNING_REMINDER_ROUTE },
        smallIcon: MORNING_REMINDER_ICON,
        iconColor: MORNING_REMINDER_ICON_COLOR,
      },
    ],
  });
}

export async function readMorningReminderUi(): Promise<MorningReminderUi> {
  if (!Capacitor.isNativePlatform()) {
    return { preferenceOn: false, permission: "prompt" };
  }
  const preferenceOn = await readPreference();
  try {
    const status = await LocalNotifications.checkPermissions();
    return {
      preferenceOn,
      permission: normalizeMorningReminderPermission(status.display),
    };
  } catch {
    return { preferenceOn, permission: "prompt" };
  }
}

/** Ask the OS only from the Settings toggle. A denial stores the reminder as off. */
export async function enableMorningReminder(locale?: string | null): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  let permission: MorningReminderPermission = "denied";
  try {
    const checked = await LocalNotifications.checkPermissions();
    permission = normalizeMorningReminderPermission(checked.display);
    if (permission !== "granted") {
      const requested = await LocalNotifications.requestPermissions();
      permission = normalizeMorningReminderPermission(requested.display);
    }
  } catch {
    permission = "denied";
  }
  const plan = planMorningReminderEnable(permission);
  await writePreference(plan.preferenceOn);
  if (!plan.schedule) {
    await cancelPending();
    return;
  }
  try {
    await scheduleDaily(reminderLocale(locale));
  } catch {
    /* next foreground sync tries again */
  }
}

export async function disableMorningReminder(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await writePreference(false);
  await cancelPending();
}

/**
 * Refresh the pending notification for the current language and device clock.
 * Does not request permission. Cancels when the reminder is off, the person
 * is signed out, or notification permission is no longer granted.
 * Opening the app does not skip that morning's reminder.
 */
export async function syncMorningReminder(options?: {
  locale?: string | null;
  signedIn?: boolean;
}): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const preferenceOn = await readPreference();
  const signedIn = options?.signedIn ?? Boolean(readSessionToken());
  let permission: MorningReminderPermission = "prompt";
  if (preferenceOn && signedIn) {
    try {
      const status = await LocalNotifications.checkPermissions();
      permission = normalizeMorningReminderPermission(status.display);
    } catch {
      permission = "denied";
    }
  }
  const plan = planMorningReminderSync({
    native: true,
    preferenceOn,
    signedIn,
    permission,
  });
  if (plan !== "schedule") {
    if (plan === "cancel") await cancelPending();
    return;
  }
  try {
    await scheduleDaily(reminderLocale(options?.locale));
  } catch {
    /* next foreground sync tries again */
  }
}

/** Sign-out drops the pending notification and keeps the saved on or off choice. */
export async function cancelMorningReminderForSignOut(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await cancelPending();
}

export async function listenForMorningReminderTap(
  openToday: () => void
): Promise<PluginListenerHandle | null> {
  if (!Capacitor.isNativePlatform()) return null;
  return LocalNotifications.addListener("localNotificationActionPerformed", (event) => {
    if (
      !shouldOpenTodayFromReminderAction({
        actionId: event.actionId,
        notificationId: event.notification?.id,
      })
    ) {
      return;
    }
    openToday();
  });
}

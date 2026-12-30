/**
 * Pure helper for the one-time Morning Reminder nudge shown after a native user checks a Move.
 * Zero runtime imports so pure Node 22 guards can unit-test it directly.
 */

export const MORNING_REMINDER_NUDGE_KEY_PREFIX = "baseline.morningReminderNudgeDismissed.";

export type NudgePermission = "prompt" | "granted" | "denied";

export function readMorningReminderNudgeDismissed(userId: number | null): boolean {
  if (userId == null || typeof window === "undefined") return false;
  try {
    return (
      window.localStorage.getItem(`${MORNING_REMINDER_NUDGE_KEY_PREFIX}${userId}`) === "1"
    );
  } catch {
    return false;
  }
}

export function writeMorningReminderNudgeDismissed(userId: number | null): void {
  if (userId == null || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${MORNING_REMINDER_NUDGE_KEY_PREFIX}${userId}`, "1");
  } catch {
    /* ignore storage failures */
  }
}

export function shouldShowMorningReminderNudge(input: {
  native: boolean;
  moveDone: boolean;
  reminderOn: boolean;
  permission: NudgePermission;
  dismissed: boolean;
}): boolean {
  return (
    input.native &&
    input.moveDone &&
    !input.reminderOn &&
    input.permission !== "denied" &&
    !input.dismissed
  );
}

import type { MessageKey } from "@/lib/i18n";

export function accountApiMessage(
  message: string,
  t: (key: MessageKey) => string,
  status?: number
) {
  if (status === 429 || /too many|rate.?limit/i.test(message)) {
    return t("settings.rateLimited");
  }
  if (/can['’]t reach the api|failed to fetch|networkerror|network request failed|load failed/i.test(message)) {
    return t("settings.networkError");
  }
  if (message === "Choose a different password.") return t("settings.chooseDifferentPassword");
  if (message === "Type your account email to confirm.") return t("settings.deleteConfirmMismatch");
  if (
    message === "Password must be at least 8 characters" ||
    message === "Password must be at least 8 characters."
  ) {
    return t("login.passwordTooShort");
  }
  if (/72\s*bytes/i.test(message)) {
    return t("login.passwordTooLong");
  }
  if (message.includes("Email or password") || /didn['’]t work/i.test(message)) {
    return t("login.genericAuthError");
  }
  return t("common.errorGeneric");
}

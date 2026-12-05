import type { Locale } from "../types";
import { messages as en, type MessageKey } from "./en";

export type { MessageKey };

function nlMessages(): Record<MessageKey, string> {
  // Asserts read catalogs.nl synchronously. Next client builds drop this
  // require and load Dutch only when that locale is active.
  if (process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "development") {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("./nl").messages as Record<MessageKey, string>;
  }
  throw new Error("Dutch catalog loads with the active locale");
}

export const catalogs: Record<Locale, Record<MessageKey, string>> = {
  en: en as unknown as Record<MessageKey, string>,
  get nl() {
    return nlMessages();
  },
};

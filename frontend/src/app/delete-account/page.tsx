"use client";

import Link from "next/link";
import { useI18n, type MessageKey } from "@/lib/i18n";

const SUPPORT_EMAIL = "baselineapp@proton.me";

const PATHS: { title: MessageKey; body: MessageKey; testId: string }[] = [
  {
    title: "deleteAccount.public.signInTitle",
    body: "deleteAccount.public.signInBody",
    testId: "delete-account-sign-in",
  },
  {
    title: "deleteAccount.public.emailTitle",
    body: "deleteAccount.public.emailBody",
    testId: "delete-account-email",
  },
];

function RichText({ text }: { text: string }) {
  const parts = text.split(SUPPORT_EMAIL);
  if (parts.length === 1) return text;
  return parts.map((part, index) => (
    <span key={index}>
      {part}
      {index < parts.length - 1 ? (
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="text-fg underline underline-offset-2 hover:underline"
        >
          {SUPPORT_EMAIL}
        </a>
      ) : null}
    </span>
  ));
}

export default function PublicDeleteAccountPage() {
  const { t, locale, setLocale, locales, labels } = useI18n();

  return (
    <div className="mx-auto max-w-prose space-y-6" data-testid="public-delete-account-page">
      <h1 className="type-title text-fg">{t("deleteAccount.public.title")}</h1>
      <p className="type-body text-fg-secondary">{t("deleteAccount.public.intro")}</p>

      {PATHS.map(({ title, body, testId }) => (
        <section key={title} className="space-y-1.5" data-testid={testId}>
          <h2 className="type-body font-medium text-fg">{t(title)}</h2>
          <p className="type-body text-fg-secondary">
            <RichText text={t(body)} />
          </p>
          {title === "deleteAccount.public.signInTitle" ? (
            <p className="type-body">
              <Link
                href="/settings/delete-account"
                data-testid="public-delete-account-settings-link"
                className="text-fg underline underline-offset-2 hover:underline"
              >
                {t("deleteAccount.public.openScreen")}
              </Link>
            </p>
          ) : null}
        </section>
      ))}

      <section className="space-y-1.5" data-testid="delete-account-removes">
        <h2 className="type-body font-medium text-fg">{t("deleteAccount.public.removesTitle")}</h2>
        <p className="type-body text-fg-secondary">{t("settings.deleteAccountHelp")}</p>
      </section>

      <p className="type-body">
        <Link
          href="/privacy"
          data-testid="public-delete-account-privacy-link"
          className="text-fg underline underline-offset-2 hover:underline"
        >
          {t("privacy.link")}
        </Link>
      </p>

      <div className="space-y-1.5 border-t border-border pt-4">
        <p className="type-caption text-fg-muted" data-testid="public-delete-account-copyright" suppressHydrationWarning>
          {t("privacy.copyright", { year: new Date().getFullYear() })}
        </p>
        <p className="type-caption text-fg-muted" data-testid="public-delete-account-disclaimer">
          {t("home.trust.disclaimer")}
        </p>
        <div
          className="flex flex-wrap items-center gap-x-1"
          data-testid="public-delete-account-locale"
          role="group"
          aria-label={t("settings.languageTitle")}
        >
          {locales.map((code) => (
            <button
              key={code}
              type="button"
              className={`inline-flex min-h-11 items-center px-2 type-caption ${
                locale === code ? "font-medium text-fg" : "text-fg-muted"
              }`}
              aria-pressed={locale === code}
              onClick={() => setLocale(code)}
            >
              {labels[code]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Heart } from "lucide-react";
import type { FirstRunBirth } from "@/components/FirstRunChartForm";
import { api, isApiError } from "@/lib/api";
import { displayType } from "@/lib/hdCore";
import { useI18n } from "@/lib/i18n";
import { writeSessionToken } from "@/lib/session";
import { profileFromChart, typeFromChart } from "@/lib/share/graphFromChart";
import { useApp } from "@/lib/store";

type Props = {
  birth: FirstRunBirth;
  chart: Record<string, unknown>;
  intent: "general" | "soul";
  onBack: () => void;
};

/**
 * Stage 4 account creation sheet for /try.
 * Creates the account, immediately saves the previewed natal chart, and routes
 * to /soul?add=person (Soul intent), /transits (general intent), or /profile on fallback.
 */
export function TrySaveSheet({ birth, chart, intent, onBack }: Props) {
  const router = useRouter();
  const { setSessionUser } = useApp();
  const { t, locale } = useI18n();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSignInHint, setShowSignInHint] = useState(false);

  const typeName = typeFromChart(chart) || "Projector";
  const profile = profileFromChart(chart);
  const cityShort = (birth.birthCity || "").split(",")[0]?.trim() || "";
  const isSoul = intent === "soul";
  const pwReady = password.length >= 8;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setShowSignInHint(false);

    const em = email.trim();
    if (!em || !password) {
      setError(t("login.missingCreateFields"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) {
      setError(t("login.invalidEmail"));
      return;
    }
    if (password.length < 8) {
      setError(t("login.passwordTooShort"));
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError(t("login.passwordTooLong"));
      return;
    }

    setBusy(true);
    try {
      const session = await api.register({
        email: em,
        password,
        preferred_locale: locale === "nl" ? "nl" : (locale as string) === "es" ? "es" : "en",
      });
      writeSessionToken(session.access_token);

      let savedOk = false;
      try {
        const saved = await api.calculateChart({
          birth_date: birth.birthDate,
          birth_time: birth.timeUnknown ? "12:00" : birth.birthTime,
          birth_city: birth.birthCity,
          lat: birth.lat,
          lon: birth.lon,
          time_unknown: birth.timeUnknown,
          label: "Me",
          slot_kind: "self",
          role: "self",
          save: true,
        });
        savedOk = Boolean(saved.natal_chart_id);
      } catch {
        savedOk = false;
      }

      setSessionUser(session.user);
      if (!savedOk) {
        router.replace("/profile");
      } else if (intent === "soul") {
        router.replace("/soul?add=person");
      } else {
        router.replace("/transits");
      }
    } catch (err) {
      const status = isApiError(err) ? err.status : 0;
      const msg = err instanceof Error ? err.message : "";
      if (status === 400) {
        const lower = msg.toLowerCase();
        if (lower.includes("email")) {
          setError(t("login.invalidEmail"));
        } else if (lower.includes("72")) {
          setError(t("login.passwordTooLong"));
        } else if (lower.includes("8")) {
          setError(t("login.passwordTooShort"));
        } else {
          setError(msg || t("login.invalidEmail"));
        }
      } else if (status === 401 || status === 403) {
        setError(t("login.genericAuthError"));
        setShowSignInHint(true);
      } else {
        setError(msg || t("login.genericAuthError"));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="try-stage-fade flex min-h-[75dvh] items-center justify-center px-4 py-10 sm:px-6"
      data-testid="try-save-sheet"
    >
      <div className="w-full max-w-md rounded-[18px] border border-border bg-elevated p-6 shadow-soft space-y-5 sm:p-7">
        <div className="space-y-2.5">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              isSoul
                ? "try-soul-pill"
                : "border border-growth bg-growth-soft text-growth-ink"
            }`}
          >
            {isSoul ? (
              <>
                <Heart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t("try.saveSoulPill")}</span>
              </>
            ) : (
              <span>
                ✓ {[displayType(typeName, locale), profile].filter(Boolean).join(" ")}
                {cityShort ? ` · ${cityShort}` : ""} · {t("try.readyPill")}
              </span>
            )}
          </div>
          <h1 className="text-3xl leading-tight text-fg [font-family:var(--font-display,inherit)]">
            {t("try.saveSheetTitle")}
          </h1>
          <p className="text-xs leading-relaxed text-fg-secondary">
            {t("try.saveSheetSub")}
          </p>
        </div>

        <form className="space-y-3.5" onSubmit={onSubmit} noValidate>
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-fg-secondary">{t("login.email")}</span>
            <input
              type="email"
              autoComplete="email"
              data-testid="try-save-email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("login.emailPlaceholder")}
              disabled={busy}
              className="min-h-12 w-full rounded-xl border border-border bg-canvas px-3.5 text-base text-fg outline-none placeholder:text-fg-muted focus:border-growth focus:ring-2 focus:ring-growth"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-fg-secondary">{t("login.password")}</span>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                autoComplete="new-password"
                data-testid="try-save-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={busy}
                className="min-h-12 w-full rounded-xl border border-border bg-canvas px-3.5 pr-12 text-base text-fg outline-none placeholder:text-fg-muted focus:border-growth focus:ring-2 focus:ring-growth"
              />
              <button
                type="button"
                onClick={() => setShowPw((prev) => !prev)}
                aria-label={showPw ? t("login.hidePassword") : t("login.showPassword")}
                className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-fg-secondary hover:text-fg"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          {pwReady ? (
            <p className="text-xs font-medium text-growth-text" data-testid="try-save-password-ready">
              ✓ {t("login.passwordReady")}
            </p>
          ) : (
            <p className="text-xs text-fg-muted">{t("login.passwordLengthHint")}</p>
          )}

          {error ? (
            <p
              role="alert"
              data-testid="try-save-error"
              className="rounded-lg border border-danger bg-danger-soft px-3 py-2 text-xs text-danger"
            >
              {error}
            </p>
          ) : null}

          {showSignInHint ? (
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center text-xs font-medium text-growth underline-offset-2 hover:underline"
            >
              {t("login.switchToSignInHint")}
            </Link>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            data-testid="try-save-submit"
            className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-growth px-4 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{busy ? t("login.creating") : t("try.finishSave")}</span>
            {busy ? null : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            data-testid="try-save-back"
            disabled={busy}
            onClick={onBack}
            className="flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium text-fg-secondary underline-offset-2 hover:underline disabled:opacity-60"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("try.backMirror")}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

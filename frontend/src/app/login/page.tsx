"use client";

import { FormEvent, KeyboardEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, FlaskConical, Orbit, Eye, EyeOff, Sparkles } from "lucide-react";
import { api, isApiError } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useLoginLocale } from "./loginLocale";
import { writeSessionToken } from "@/lib/session";
import { clearPendingSoulInvite, readPendingSoulInvite } from "@/lib/soulInvitePending";
import { postSignInPath } from "@/lib/youChart";
import Link from "next/link";
import Image from "next/image";
import "./login-editorial-paper.css";

type Mode = "signin" | "create" | "forgot";

export default function LoginPage() {
  const router = useRouter();
  const { setSessionUser } = useApp();
  const { t, locale, setLocale, locales, labels } = useLoginLocale();
  const pillars = [
    { icon: Orbit, title: t("login.pillar.chart.title"), body: t("login.pillar.chart.body") },
    { icon: Activity, title: t("login.pillar.today.title"), body: t("login.pillar.today.body") },
    { icon: FlaskConical, title: t("login.pillar.protocols.title"), body: t("login.pillar.protocols.body") },
    { icon: Sparkles, title: t("login.pillar.soul.title"), body: t("login.pillar.soul.body") },
  ];
  const [mode, setMode] = useState<Mode>("signin");
  const signInTabRef = useRef<HTMLButtonElement>(null);
  const createTabRef = useRef<HTMLButtonElement>(null);
  const [identifier, setIdentifier] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [showSignInHint, setShowSignInHint] = useState(false);
  const [loading, setLoading] = useState(false);

  function selectAuthMode(next: "signin" | "create", focusTab = false) {
    if (next === "signin" && mode === "create" && email.trim() && !identifier.trim()) {
      setIdentifier(email.trim());
    } else if (next === "create" && mode === "signin" && identifier.includes("@") && !email.trim()) {
      setEmail(identifier.trim());
    }
    setMode(next);
    setError(null);
    setInfo(null);
    setShowSignInHint(false);
    if (focusTab) {
      requestAnimationFrame(() => {
        (next === "signin" ? signInTabRef : createTabRef).current?.focus();
      });
    }
  }

  function onAuthTabKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      selectAuthMode(mode === "signin" ? "create" : "signin", true);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectAuthMode("signin", true);
    } else if (e.key === "End") {
      e.preventDefault();
      selectAuthMode("create", true);
    }
  }

  async function applySession(
    accessToken: string,
    user: Parameters<typeof setSessionUser>[0],
    intent: "create" | "signin"
  ) {
    writeSessionToken(accessToken);
    setSessionUser(user);
    const pendingInvite = readPendingSoulInvite();
    if (pendingInvite) {
      clearPendingSoulInvite();
      router.replace(`/meet?c=${encodeURIComponent(pendingInvite)}`);
      return;
    }
    // Create-account always lands on Chart. Sign-in checks /charts for a You natal;
    // if that check is unknown, land on /profile (returners with a You chart go to Today).
    if (intent === "create") {
      router.replace("/profile");
      return;
    }
    const path = await postSignInPath(user.id);
    router.replace(path);
  }

  async function onSignIn(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setShowSignInHint(false);
    const u = identifier.trim();
    if (!u || !password) {
      setError(t("login.missingCreds"));
      return;
    }
    setLoading(true);
    try {
      const session = await api.login(u, password);
      await applySession(session.access_token, session.user, "signin");
    } catch (err) {
      const status = isApiError(err) ? err.status : 0;
      if (status === 400 || status === 401 || status === 403) {
        setError(t("login.genericAuthError"));
      } else {
        setError(err instanceof Error && err.message ? err.message : t("login.genericAuthError"));
      }
    } finally {
      setLoading(false);
    }
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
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
    setLoading(true);
    try {
      const session = await api.register({
        email: em,
        password,
        preferred_locale: locale === "nl" ? "nl" : (locale as string) === "es" ? "es" : "en",
      });
      await applySession(session.access_token, session.user, "create");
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
      setLoading(false);
    }
  }

  async function onForgot(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const em = email.trim();
    if (!em) {
      setError(t("login.missingForgotEmail"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) {
      setError(t("login.invalidEmail"));
      return;
    }
    setLoading(true);
    try {
      await api.forgotPassword(em);
      setInfo(t("login.resetSent"));
    } catch (err) {
      const status = isApiError(err) ? err.status : 0;
      if (status === 429) {
        setError(t("settings.rateLimited"));
      } else if (status === 400 || status === 422) {
        setError(t("login.invalidEmail"));
      } else {
        setError(t("settings.networkError"));
      }
    } finally {
      setLoading(false);
    }
  }

  const supportLine = (
    <p className="mt-4 type-caption text-fg-secondary">
      {t("login.supportPrefix")}{" "}
      <a className="text-growth underline-offset-2 hover:underline" href="mailto:baselineapp@proton.me">
        baselineapp@proton.me
      </a>
    </p>
  );

  return (
    <div className="relative min-h-[calc(100dvh-0px)] overflow-x-clip bg-canvas">
      <div aria-hidden className="login-paper-grain" />

      <div className="relative z-[1] mx-auto grid min-h-[100dvh] max-w-6xl gap-8 px-4 py-6 lg:grid-cols-2 lg:items-start lg:gap-12 lg:py-10">
        <section className="order-2 space-y-6 lg:order-1 lg:pr-4">
          <div className="login-story-lockup hidden lg:block">
            <p className="login-wordmark">{t("brand.name")}</p>
            <span className="login-wordmark-rule" aria-hidden="true" />
          </div>
          <h1 className="max-lg:!mt-0 max-w-lg text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            {t("login.headline")}
            <span className="mt-2 hidden text-xl font-normal text-fg-secondary sm:text-2xl lg:block">
              {t("login.subhead")}
            </span>
          </h1>
          <p className="max-w-md type-body leading-relaxed text-fg-secondary">{t("login.intro")}</p>
          <Link
            href="/try"
            data-testid="login-try-chart-cta"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-growth bg-growth-soft px-4 text-sm font-semibold text-growth-ink transition hover:opacity-90"
          >
            {t("login.tryChartCta")} →
          </Link>
          <ul className="grid sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-1">
            {pillars.map(({ icon: Icon, title, body }) => (
              <li key={title} className="login-pillar">
                <span className="login-pillar-icon">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="font-medium text-fg">{title}</p>
                  <p className="mt-0.5 type-body text-fg-secondary">{body}</p>
                </div>
              </li>
            ))}
          </ul>
          <figure className="login-product-still-frame" data-testid="login-product-still">
            <Image
              src="/login/today-after-chart.png"
              alt={t("login.productStillAlt")}
              width={780}
              height={884}
            />
            <figcaption className="type-caption text-fg-secondary">
              {t("login.productStillCaption")}
            </figcaption>
          </figure>
        </section>

        <section className="order-1 w-full max-w-md justify-self-center lg:order-2 lg:justify-self-end">
          <div className="mb-6 lg:hidden" data-testid="login-mobile-brand">
            <p className="login-wordmark">{t("brand.name")}</p>
            <span className="login-wordmark-rule" aria-hidden="true" />
            <p className="login-wordmark-subhead type-meta">{t("login.subhead")}</p>
          </div>
          <div className="rounded-2xl border border-border bg-elevated p-6 sm:p-8">
            {mode !== "forgot" && (
              <div className="login-tabs" role="tablist" aria-label={t("login.title")}>
                <button
                  ref={signInTabRef}
                  type="button"
                  role="tab"
                  aria-selected={mode === "signin"}
                  tabIndex={mode === "signin" ? 0 : -1}
                  className={`login-tab min-h-11 flex-1 type-body ${
                    mode === "signin" ? "login-tab-selected text-fg font-semibold" : "font-medium text-fg-secondary hover:text-fg"
                  }`}
                  onClick={() => selectAuthMode("signin")}
                  onKeyDown={onAuthTabKeyDown}
                  data-testid="login-tab-signin"
                >
                  {t("login.title")}
                </button>
                <button
                  ref={createTabRef}
                  type="button"
                  role="tab"
                  aria-selected={mode === "create"}
                  tabIndex={mode === "create" ? 0 : -1}
                  className={`login-tab min-h-11 flex-1 type-body ${
                    mode === "create" ? "login-tab-selected text-fg font-semibold" : "font-medium text-fg-secondary hover:text-fg"
                  }`}
                  onClick={() => selectAuthMode("create")}
                  onKeyDown={onAuthTabKeyDown}
                  data-testid="login-tab-create"
                >
                  {t("login.createAccount")}
                </button>
              </div>
            )}

            {mode === "signin" && (
              <>
                <p className="mt-5 type-body text-fg-secondary">{t("login.hintEmail")}</p>
                <form className="mt-6 space-y-4" onSubmit={onSignIn} noValidate>
                  <label className="block space-y-1.5">
                    <span className="type-body font-medium text-fg-secondary">{t("login.email")}</span>
                    <input
                      autoComplete="username"
                      className="min-h-12 w-full rounded-xl border border-border bg-canvas px-3.5 text-base text-fg outline-none placeholder:text-fg-muted focus:border-growth focus:ring-2 focus:ring-focus"
                      placeholder={t("login.emailPlaceholder")}
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      disabled={loading}
                      data-testid="login-username"
                    />
                  </label>
                  <PasswordField
                    showPw={showPw}
                    setShowPw={setShowPw}
                    password={password}
                    setPassword={setPassword}
                    loading={loading}
                    t={t}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="inline-flex min-h-11 items-center type-body font-medium text-growth underline-offset-2 hover:underline"
                    onClick={() => {
                      setMode("forgot");
                      setError(null);
                      setInfo(null);
                      setShowSignInHint(false);
                      setEmail(identifier.includes("@") ? identifier : "");
                    }}
                    data-testid="login-forgot-link"
                  >
                    {t("login.forgotPassword")}
                  </button>
                  {error && <AuthError message={error} />}
                  <button
                    type="submit"
                    disabled={loading}
                    data-testid="login-submit"
                    className="flex min-h-12 w-full items-center justify-center rounded-xl bg-growth px-4 text-base font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? t("login.submitting") : t("login.submit")}
                  </button>
                </form>
                {supportLine}
              </>
            )}

            {mode === "create" && (
              <>
                <p className="mt-5 type-body text-fg-secondary">{t("login.hintCreate")}</p>
                <p className="mt-3 rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-fg-secondary">
                  {t("login.tryChartCreateLead")}{" "}
                  <Link
                    href="/try"
                    data-testid="login-create-try-link"
                    className="font-semibold text-growth underline-offset-2 hover:underline"
                  >
                    {t("login.tryChartCreateLink")}
                  </Link>
                </p>
                <form className="mt-6 space-y-4" onSubmit={onCreate} noValidate>
                  <label className="block space-y-1.5">
                    <span className="type-body font-medium text-fg-secondary">{t("login.email")}</span>
                    <input
                      autoComplete="email"
                      type="email"
                      className="min-h-12 w-full rounded-xl border border-border bg-canvas px-3.5 text-base text-fg outline-none placeholder:text-fg-muted focus:border-growth focus:ring-2 focus:ring-growth"
                      placeholder={t("login.emailPlaceholder")}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                      data-testid="create-email"
                    />
                  </label>
                  <PasswordField
                    showPw={showPw}
                    setShowPw={setShowPw}
                    password={password}
                    setPassword={setPassword}
                    loading={loading}
                    t={t}
                    autoComplete="new-password"
                  />
                  {password.length >= 8 ? (
                    <p
                      className="type-caption font-medium text-growth"
                      data-testid="create-password-ready"
                    >
                      ✓ {t("login.passwordReady")}
                    </p>
                  ) : (
                    <p className="type-caption text-fg-secondary">{t("login.passwordLengthHint")}</p>
                  )}
                  {error && <AuthError message={error} />}
                  {showSignInHint && (
                    <button
                      type="button"
                      data-testid="create-switch-to-signin-hint"
                      onClick={() => {
                        setIdentifier(email.trim());
                        setMode("signin");
                        setError(null);
                        setInfo(null);
                        setShowSignInHint(false);
                      }}
                      className="inline-flex min-h-11 items-center type-body font-medium text-growth underline-offset-2 hover:underline"
                    >
                      {t("login.switchToSignInHint")}
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    data-testid="create-submit"
                    className="flex min-h-12 w-full items-center justify-center rounded-xl bg-growth px-4 text-base font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? t("login.creating") : t("login.createAccount")}
                  </button>
                </form>
                {supportLine}
              </>
            )}

            {mode === "forgot" && (
              <>
                <h2 className="text-xl font-semibold text-fg">{t("login.forgotPassword")}</h2>
                <p className="mt-1 type-body text-fg-secondary">{t("login.forgotHint")}</p>
                <form className="mt-6 space-y-4" onSubmit={onForgot} noValidate>
                  <label className="block space-y-1.5">
                    <span className="type-body font-medium text-fg-secondary">{t("login.email")}</span>
                    <input
                      autoComplete="email"
                      type="email"
                      className="min-h-12 w-full rounded-xl border border-border bg-canvas px-3.5 text-base text-fg outline-none placeholder:text-fg-muted focus:border-growth focus:ring-2 focus:ring-focus"
                      placeholder={t("login.emailPlaceholder")}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                      data-testid="forgot-email"
                    />
                  </label>
                  {error && <AuthError message={error} />}
                  {info && (
                    <p
                      role="status"
                      className="rounded-lg border border-growth bg-growth-soft px-3 py-2 type-body text-growth-ink"
                      data-testid="forgot-success"
                    >
                      {info}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    data-testid="forgot-submit"
                    className="flex min-h-12 w-full items-center justify-center rounded-xl bg-growth px-4 text-base font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? t("login.submitting") : t("login.sendResetLink")}
                  </button>
                </form>
                <button
                  type="button"
                  className="mt-4 inline-flex min-h-11 items-center type-body text-fg-secondary underline-offset-2 hover:underline"
                  onClick={() => {
                    setMode("signin");
                    setInfo(null);
                    setError(null);
                  }}
                  data-testid="login-back-to-signin"
                >
                  {t("login.backToSignIn")}
                </button>
                {supportLine}
              </>
            )}
          </div>
          <p
            className="mt-4 text-center type-caption text-fg-secondary"
            data-testid="login-privacy-footer"
          >
            <Link
              href="/privacy"
              className="text-fg-secondary underline-offset-2 hover:underline"
            >
              {t("privacy.link")}
            </Link>
            <span aria-hidden className="mx-1.5">
              ·
            </span>
            <span suppressHydrationWarning>{t("privacy.copyrightShort", { year: new Date().getFullYear() })}</span>
          </p>
          <p
            className="mt-1 text-center type-caption text-fg-secondary"
            data-testid="login-disclaimer-footer"
          >
            {t("home.trust.disclaimer")}
          </p>
          <div
            className="mt-1 flex flex-wrap items-center justify-center gap-x-1 text-fg-secondary"
            data-testid="login-locale"
            role="group"
            aria-label={t("settings.languageTitle")}
          >
            {locales.map((code) => (
              <button
                key={code}
                type="button"
                className={`inline-flex min-h-11 items-center px-2 type-caption ${
                  locale === code ? "font-medium text-fg" : "text-fg-secondary"
                }`}
                aria-pressed={locale === code}
                onClick={() => setLocale(code)}
              >
                {labels[code]}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function AuthError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-lg border border-danger bg-danger-soft px-3 py-2 type-body text-danger"
      data-testid="login-error"
    >
      {message}
    </p>
  );
}

function PasswordField({
  showPw,
  setShowPw,
  password,
  setPassword,
  loading,
  t,
  autoComplete,
}: {
  showPw: boolean;
  setShowPw: (v: boolean | ((p: boolean) => boolean)) => void;
  password: string;
  setPassword: (v: string) => void;
  loading: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: any) => string;
  autoComplete: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="type-body font-medium text-fg-secondary">{t("login.password")}</span>
      <div className="relative">
        <input
          type={showPw ? "text" : "password"}
          autoComplete={autoComplete}
          className="min-h-12 w-full rounded-xl border border-border bg-canvas px-3.5 pr-14 text-base text-fg outline-none placeholder:text-fg-muted focus:border-growth focus:ring-2 focus:ring-focus"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={loading}
          data-testid="login-password"
        />
        <button
          type="button"
          className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-fg-secondary hover:text-fg"
          onClick={() => setShowPw((v) => !v)}
          aria-label={showPw ? t("login.hidePassword") : t("login.showPassword")}
          data-testid="login-password-eye"
        >
          {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </label>
  );
}

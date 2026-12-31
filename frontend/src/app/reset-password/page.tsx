"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { api, isApiError } from "@/lib/api";
import { useApp } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { writeSessionToken } from "@/lib/session";
import Link from "next/link";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [token, setToken] = useState(() => (params.get("token") || "").trim());
  const { setSessionUser } = useApp();
  const { t } = useI18n();
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForgotLink, setShowForgotLink] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const incoming = (params.get("token") || "").trim();
    if (incoming) {
      setToken((prev) => prev || incoming);
    }
    if (typeof window !== "undefined" && window.location.search.includes("token=")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [params]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setShowForgotLink(false);
    if (!token) {
      setError(t("reset.expired"));
      setShowForgotLink(true);
      return;
    }
    if (!password.trim() || password.length < 8) {
      setError(t("login.passwordTooShort"));
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError(t("login.passwordTooLong"));
      return;
    }
    setLoading(true);
    try {
      const session = await api.resetPassword(token, password);
      writeSessionToken(session.access_token);
      setSessionUser(session.user);
      router.replace("/");
    } catch (err) {
      const status = isApiError(err) ? err.status : 0;
      const msg = (err instanceof Error ? err.message : "").toLowerCase();
      if (status === 429) {
        setError(t("settings.rateLimited"));
      } else if (status === 400) {
        if (msg.includes("72")) {
          setError(t("login.passwordTooLong"));
        } else if (msg.includes("at least 8")) {
          setError(t("login.passwordTooShort"));
        } else {
          setError(t("reset.expired"));
          setShowForgotLink(true);
        }
      } else if (status === 401 || status === 404) {
        setError(t("reset.expired"));
        setShowForgotLink(true);
      } else {
        setError(t("settings.networkError"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-elevated p-6 shadow-soft sm:p-8">
      <h1 className="text-xl font-semibold text-fg">{t("reset.title")}</h1>
      <p className="mt-1 type-body text-fg-muted">{t("reset.hint")}</p>
      {!token ? (
        <div className="mt-6 space-y-3">
          <p role="alert" className="rounded-lg border border-danger bg-danger-soft px-3 py-2 type-body text-danger">
            {t("reset.expired")}
          </p>
          <Link href="/login" className="inline-block font-medium text-growth underline-offset-2 hover:underline">
            {t("login.forgotPassword")}
          </Link>
        </div>
      ) : (
        <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
          <label className="block space-y-1.5">
            <span className="type-body font-medium text-fg-secondary">{t("login.password")}</span>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                autoComplete="new-password"
                className="min-h-12 w-full rounded-xl border border-border bg-canvas px-3.5 pr-12 text-base text-fg outline-none placeholder:text-fg-muted focus:border-growth focus:ring-2 focus:ring-focus"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                data-testid="reset-password"
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-fg-muted hover:text-fg"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? t("login.hidePassword") : t("login.showPassword")}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>
          {error && (
            <p role="alert" className="rounded-lg border border-danger bg-danger-soft px-3 py-2 type-body text-danger">
              {error}
              {showForgotLink ? (
                <>
                  {" "}
                  <Link href="/login" className="font-medium underline-offset-2 hover:underline">
                    {t("login.forgotPassword")}
                  </Link>
                </>
              ) : null}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            data-testid="reset-submit"
            className="flex min-h-12 w-full items-center justify-center rounded-xl bg-growth px-4 text-base font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:opacity-60"
          >
            {loading ? t("login.submitting") : t("reset.submit")}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="safe-area-x flex min-h-[100dvh] flex-col bg-canvas">
      <div className="flex flex-1 items-start justify-center px-4 py-10">
        <Suspense fallback={<div className="type-body text-fg-muted">…</div>}>
          <ResetForm />
        </Suspense>
      </div>
    </div>
  );
}

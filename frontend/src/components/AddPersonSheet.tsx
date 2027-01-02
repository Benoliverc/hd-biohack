"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Heart, X } from "lucide-react";
import { api, type SavedChartRow } from "@/lib/api";
import { BirthDateInput } from "@/components/BirthDateInput";
import { CityPicker } from "@/components/CityPicker";
import { useApp } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { useDialogFocusReturn } from "@/lib/useDialogFocusReturn";
import { triggerHaptic } from "@/lib/haptics";

export type AddPersonSheetProps = {
  open: boolean;
  onClose: () => void;
  onCreated: (row: SavedChartRow) => void;
  context: "chart" | "soul";
  savedCount?: number;
  maxPeople?: number;
  defaultRole?: "person" | "partner";
  onInvite?: () => void;
};

type FieldErrors = {
  name?: string;
  date?: string;
  time?: string;
  city?: string;
};

export function AddPersonSheet({
  open,
  onClose,
  onCreated,
  context,
  savedCount,
  maxPeople = 10,
  defaultRole = "person",
  onInvite,
}: AddPersonSheetProps) {
  const { user, ensureUser } = useApp();
  const { t } = useI18n();
  const titleId = useId();
  const dateLabelId = useId();
  const nameInputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [name, setName] = useState("");
  const [role, setRole] = useState<"person" | "partner">(defaultRole);
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [birthCity, setBirthCity] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lon, setLon] = useState<number | null>(null);
  const [timezone, setTimezone] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  savingRef.current = saving;

  useDialogFocusReturn(open);

  const resetForm = () => {
    setName("");
    setRole(defaultRole);
    setBirthDate("");
    setBirthTime("");
    setTimeUnknown(false);
    setBirthCity("");
    setLat(null);
    setLon(null);
    setTimezone(null);
    setFieldErrors({});
    setSaveError(null);
  };

  useEffect(() => {
    if (!open) {
      setName("");
      setRole(defaultRole);
      setBirthDate("");
      setBirthTime("");
      setTimeUnknown(false);
      setBirthCity("");
      setLat(null);
      setLon(null);
      setTimezone(null);
      setFieldErrors({});
      setSaveError(null);
      return;
    }
    setRole(defaultRole);
    setFieldErrors({});
    setSaveError(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => {
      nameInputRef.current?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !savingRef.current) {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, defaultRole]);

  if (!open || typeof document === "undefined") return null;

  const atLimit = savedCount != null && savedCount >= maxPeople;

  const handleClose = () => {
    if (saving) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || atLimit) return;
    setSaveError(null);

    const trimmedName = name.trim();
    const trimmedCity = birthCity.trim();
    const nextErrors: FieldErrors = {};

    if (!trimmedName) {
      nextErrors.name = t("addPerson.errorName");
    } else if (trimmedName.toLowerCase() === "me") {
      nextErrors.name = t("addPerson.errorNameMe");
    }
    if (!birthDate) {
      nextErrors.date = t("chart.firstRun.errorDate");
    }
    if (!timeUnknown && !birthTime) {
      nextErrors.time = t("chart.firstRun.errorTime");
    }
    if (lat == null || lon == null) {
      if (trimmedCity.length < 2) {
        nextErrors.city = t("addPerson.errorCity");
      }
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      let resolvedCity = trimmedCity;
      let useLat = lat;
      let useLon = lon;
      let useTz = timezone;

      if (useLat == null || useLon == null) {
        try {
          const place = await api.geocode(resolvedCity);
          resolvedCity = place.display_name;
          useLat = place.lat;
          useLon = place.lon;
          if (place.timezone) useTz = place.timezone;
          setBirthCity(resolvedCity);
          setLat(useLat);
          setLon(useLon);
          if (place.timezone) setTimezone(place.timezone);
        } catch {
          setFieldErrors((prev) => ({ ...prev, city: t("chart.firstRun.cityNotFound") }));
          return;
        }
      }

      const activeUser = user ?? (await ensureUser());
      if (!activeUser?.id) {
        setSaveError(t("addPerson.errorSave"));
        return;
      }

      const birthTimeFull = timeUnknown
        ? "12:00:00"
        : birthTime.length === 5
          ? `${birthTime}:00`
          : birthTime;

      const res = await api.calculateChart({
        birth_date: birthDate,
        birth_time: birthTimeFull,
        birth_city: resolvedCity,
        user_id: activeUser.id,
        save: true,
        lat: useLat,
        lon: useLon,
        label: trimmedName,
        slot_kind: "friend",
        role,
        time_unknown: timeUnknown,
      });

      if (!res.natal_chart_id) {
        setSaveError(t("addPerson.errorSave"));
        return;
      }

      const chartTz =
        typeof res.chart?.timezone === "string" ? (res.chart.timezone as string) : null;
      const createdRow: SavedChartRow = {
        id: Number(res.natal_chart_id),
        label: trimmedName,
        slot_kind: "friend",
        role,
        birth_date: birthDate,
        birth_time: birthTimeFull,
        time_unknown: timeUnknown,
        birth_city: resolvedCity,
        lat: useLat ?? undefined,
        lon: useLon ?? undefined,
        timezone: chartTz || useTz,
        type: String(res.chart?.type ?? ""),
        profile: String(res.chart?.profile ?? ""),
        chart: res.chart as Record<string, unknown>,
      };

      void triggerHaptic("light");
      resetForm();
      onCreated(createdRow);
    } catch (err) {
      setSaveError(err instanceof Error && err.message ? err.message : t("addPerson.errorSave"));
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      data-testid="add-person-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="add-person-sheet"
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-border bg-elevated px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 shadow-soft sm:max-w-lg sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 id={titleId} className="type-title text-fg">
              {t("addPerson.title")}
            </h2>
            <p className="type-body text-fg-secondary">
              {context === "soul" ? t("addPerson.subtitleSoul") : t("addPerson.subtitleChart")}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            aria-label={t("addPerson.closeAria")}
            data-testid="add-person-close"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-border bg-canvas text-fg-secondary transition hover:bg-sunken hover:text-fg disabled:opacity-60"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        {context === "soul" && onInvite ? (
          <button
            type="button"
            data-testid="add-person-invite-banner"
            onClick={() => {
              handleClose();
              onInvite();
            }}
            className="mt-4 flex w-full items-start justify-between gap-3 rounded-xl border border-border bg-canvas px-3.5 py-3 text-left transition hover:bg-sunken"
          >
            <span className="min-w-0 space-y-0.5">
              <span className="block text-xs font-semibold text-fg">
                {t("soulLink.addBannerTitle")}
              </span>
              <span className="block text-xs leading-relaxed text-fg-secondary">
                {t("soulLink.addBannerBody")}
              </span>
            </span>
            <span className="shrink-0 self-center text-xs font-semibold text-growth-text">
              {t("soulLink.inviteShort")}
            </span>
          </button>
        ) : null}

        {atLimit ? (
          <p
            role="status"
            data-testid="add-person-limit"
            className="mt-4 rounded-xl border border-energy bg-energy-soft px-3.5 py-2.5 type-body text-energy-ink"
          >
            {t("addPerson.limitReached", { max: maxPeople })}
          </p>
        ) : null}

        <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-fg">{t("addPerson.nameLabel")}</span>
              <input
                ref={nameInputRef}
                type="text"
                data-testid="add-person-name"
                value={name}
                disabled={saving || atLimit}
                maxLength={128}
                placeholder={t("addPerson.namePlaceholder")}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
                }}
                className={`min-h-11 w-full rounded-lg border bg-sunken px-3 py-2 text-base text-fg outline-none placeholder:text-fg-muted focus:border-growth disabled:opacity-60 sm:text-sm ${
                  fieldErrors.name ? "border-danger" : "border-border"
                }`}
                aria-invalid={fieldErrors.name ? true : undefined}
              />
            </label>
            {fieldErrors.name ? (
              <p className="type-caption text-danger" data-testid="add-person-name-error">
                {fieldErrors.name}
              </p>
            ) : null}

            <div className="space-y-1">
              <span className="block type-caption text-fg-secondary">{t("addPerson.roleLabel")}</span>
              <div
                className="inline-flex gap-1.5 rounded-xl border border-border bg-sunken p-1"
                role="group"
                aria-label={t("addPerson.roleLabel")}
              >
                <button
                  type="button"
                  data-testid="add-person-role-person"
                  aria-pressed={role === "person"}
                  disabled={saving || atLimit}
                  onClick={() => setRole("person")}
                  className={`min-h-10 rounded-lg border px-3.5 py-1.5 text-sm font-medium transition disabled:opacity-60 ${
                    role === "person"
                      ? "border-growth bg-growth-soft text-growth-ink"
                      : "border-transparent text-fg-secondary hover:text-fg"
                  }`}
                >
                  {t("chart.people.personFallback")}
                </button>
                <button
                  type="button"
                  data-testid="add-person-role-partner"
                  aria-pressed={role === "partner"}
                  disabled={saving || atLimit}
                  onClick={() => setRole("partner")}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-sm font-medium transition disabled:opacity-60 ${
                    role === "partner"
                      ? "border-energy bg-energy-soft text-energy-ink"
                      : "border-transparent text-fg-secondary hover:text-fg"
                  }`}
                >
                  <Heart
                    className="h-3.5 w-3.5 shrink-0"
                    fill={role === "partner" ? "currentColor" : "none"}
                    aria-hidden
                  />
                  <span>{t("chart.people.partnerRole")}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <span id={dateLabelId} className="block text-sm font-medium text-fg">
              {t("chart.firstRun.dateLabel")}
            </span>
            <BirthDateInput
              value={birthDate}
              testId="add-person-birth-date"
              ariaLabelledBy={dateLabelId}
              disabled={saving || atLimit}
              invalid={Boolean(fieldErrors.date)}
              onChange={(nextIso) => {
                setBirthDate(nextIso);
                if (fieldErrors.date) setFieldErrors((prev) => ({ ...prev, date: undefined }));
              }}
            />
            {fieldErrors.date ? (
              <p className="type-caption text-danger" data-testid="add-person-date-error">
                {fieldErrors.date}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-fg">{t("chart.firstRun.timeLabel")}</span>
              <input
                type="time"
                step={60}
                data-testid="add-person-birth-time"
                value={birthTime}
                disabled={saving || atLimit || timeUnknown}
                onChange={(e) => {
                  setBirthTime(e.target.value);
                  if (fieldErrors.time) setFieldErrors((prev) => ({ ...prev, time: undefined }));
                }}
                className={`min-h-11 w-full rounded-lg border bg-sunken px-3 py-2 text-base text-fg outline-none focus:border-growth disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
                  fieldErrors.time ? "border-danger" : "border-border"
                }`}
                aria-invalid={fieldErrors.time ? true : undefined}
              />
            </label>
            {fieldErrors.time ? (
              <p className="type-caption text-danger" data-testid="add-person-time-error">
                {fieldErrors.time}
              </p>
            ) : null}
            <label className="flex min-h-10 items-center gap-2 text-fg">
              <input
                type="checkbox"
                data-testid="add-person-time-unknown"
                checked={timeUnknown}
                disabled={saving || atLimit}
                onChange={(e) => {
                  const on = e.target.checked;
                  setTimeUnknown(on);
                  if (on && fieldErrors.time) {
                    setFieldErrors((prev) => ({ ...prev, time: undefined }));
                  }
                }}
                className="h-4 w-4 shrink-0 rounded border-border"
              />
              <span className="type-body">{t("addPerson.timeUnknownShort")}</span>
            </label>
            {timeUnknown ? (
              <p className="type-caption text-fg-secondary" data-testid="add-person-time-unknown-note">
                {t("addPerson.timeUnknownNote")}
              </p>
            ) : null}
          </div>

          <CityPicker
            variant="first-run"
            dropdownMode="inline"
            value={birthCity}
            lat={lat}
            lon={lon}
            timezone={timezone}
            birthDate={birthDate}
            birthTime={birthTime}
            fieldError={fieldErrors.city ?? null}
            disabled={saving || atLimit}
            onChange={(city, nextLat, nextLon, nextTz) => {
              setBirthCity(city);
              setLat(nextLat);
              setLon(nextLon);
              setTimezone(nextTz === undefined ? timezone : nextTz);
              if (((nextLat != null && nextLon != null) || city.trim().length >= 2) && fieldErrors.city) {
                setFieldErrors((prev) => ({ ...prev, city: undefined }));
              }
            }}
          />

          {saveError ? (
            <p
              role="alert"
              data-testid="add-person-save-error"
              className="rounded-lg border border-danger bg-danger-soft px-3 py-2 type-body text-danger"
            >
              {saveError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              data-testid="add-person-cancel"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-canvas px-4 py-2.5 text-sm font-medium text-fg hover:bg-sunken disabled:opacity-60"
            >
              {t("addPerson.cancel")}
            </button>
            <button
              type="submit"
              disabled={saving || atLimit}
              data-testid="add-person-submit"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-growth px-5 py-2.5 text-sm font-semibold text-fg-inverse transition hover:bg-growth-deep disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? t("addPerson.saving")
                : context === "soul"
                  ? t("addPerson.saveSoul")
                  : t("addPerson.saveChart")}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

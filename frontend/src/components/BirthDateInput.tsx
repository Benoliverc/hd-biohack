"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useI18n } from "@/lib/i18n";
import {
  buildIsoBirthDate,
  isInvalidCompleteBirthDate,
  MONTH_OPTIONS_EN,
  MONTH_OPTIONS_ES,
  MONTH_OPTIONS_NL,
  parseIsoBirthDate,
  type BirthDateParts,
} from "@/lib/birthDateParts";

type Props = {
  value: string;
  onChange: (iso: string) => void;
  disabled?: boolean;
  testId?: string;
  dayInputRef?: RefObject<HTMLInputElement>;
  invalid?: boolean;
  ariaLabelledBy?: string;
};

export function BirthDateInput({
  value,
  onChange,
  disabled = false,
  testId,
  dayInputRef,
  invalid = false,
  ariaLabelledBy,
}: Props) {
  const { t, locale } = useI18n();
  const [draft, setDraft] = useState<BirthDateParts>(() => parseIsoBirthDate(value));
  const lastEmittedRef = useRef<string>(value);
  const internalDayRef = useRef<HTMLInputElement>(null);
  const monthRef = useRef<HTMLSelectElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);
  const dayRef = dayInputRef ?? internalDayRef;

  useEffect(() => {
    if (value !== lastEmittedRef.current) {
      lastEmittedRef.current = value;
      setDraft(parseIsoBirthDate(value));
    }
  }, [value]);

  const commit = (next: BirthDateParts) => {
    setDraft(next);
    const nextIso = buildIsoBirthDate(next.day, next.month, next.year);
    if (nextIso !== lastEmittedRef.current) {
      lastEmittedRef.current = nextIso;
      onChange(nextIso);
    }
  };

  const invalidComplete = isInvalidCompleteBirthDate(draft.day, draft.month, draft.year);
  const showErrorBorder = invalid || invalidComplete;
  const fieldClass = `min-h-11 w-full rounded-lg border bg-sunken px-2.5 py-2 text-base text-fg outline-none focus:border-growth disabled:cursor-wait disabled:opacity-60 sm:text-sm ${
    showErrorBorder ? "border-danger" : "border-border"
  }`;
  const months =
    locale === "nl"
      ? MONTH_OPTIONS_NL
      : (locale as string) === "es"
        ? MONTH_OPTIONS_ES
        : MONTH_OPTIONS_EN;

  return (
    <div className="space-y-1">
      <div
        role="group"
        aria-labelledby={ariaLabelledBy}
        data-testid={testId}
        className="grid grid-cols-[4.25rem_minmax(0,1fr)_5.25rem] gap-2"
      >
        <input
          ref={dayRef}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={2}
          autoComplete="bday-day"
          aria-label={t("chart.birthDate.day")}
          placeholder={t("chart.birthDate.dayPlaceholder")}
          data-testid={testId ? `${testId}-day` : undefined}
          className={fieldClass}
          value={draft.day}
          disabled={disabled}
          aria-invalid={showErrorBorder ? true : undefined}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
            commit({ ...draft, day: digits });
            if (digits.length === 2) {
              const d = Number(digits);
              if (d >= 1 && d <= 31) {
                monthRef.current?.focus();
              }
            }
          }}
        />
        <select
          ref={monthRef}
          autoComplete="bday-month"
          aria-label={t("chart.birthDate.month")}
          data-testid={testId ? `${testId}-month` : undefined}
          className={fieldClass}
          value={draft.month}
          disabled={disabled}
          aria-invalid={showErrorBorder ? true : undefined}
          onChange={(e) => {
            const nextMonth = e.target.value;
            commit({ ...draft, month: nextMonth });
            if (nextMonth && !draft.year) {
              yearRef.current?.focus();
            }
          }}
        >
          <option value="">{t("chart.birthDate.month")}</option>
          {months.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <input
          ref={yearRef}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          autoComplete="bday-year"
          aria-label={t("chart.birthDate.year")}
          placeholder={t("chart.birthDate.yearPlaceholder")}
          data-testid={testId ? `${testId}-year` : undefined}
          className={fieldClass}
          value={draft.year}
          disabled={disabled}
          aria-invalid={showErrorBorder ? true : undefined}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
            commit({ ...draft, year: digits });
          }}
        />
      </div>
      {invalidComplete ? (
        <p
          className="type-caption text-danger"
          data-testid={testId ? `${testId}-invalid` : undefined}
        >
          {t("chart.birthDate.invalid")}
        </p>
      ) : null}
    </div>
  );
}

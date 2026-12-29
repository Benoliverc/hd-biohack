"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { SavedChartRow } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { quietTypeProfile, soulPersonDisplayName } from "@/lib/soulPairNames";

type SoulConnectSheetProps = {
  open: boolean;
  personOptions: SavedChartRow[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onClose: () => void;
  onAddPerson?: () => void;
};

export default function SoulConnectSheet({
  open,
  personOptions,
  selectedId,
  onSelect,
  onClose,
  onAddPerson,
}: SoulConnectSheetProps) {
  const { t } = useI18n();
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const grabStartY = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const sheet = sheetRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusables = () =>
      sheet
        ? Array.from(
            sheet.querySelectorAll<HTMLElement>(
              'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => !el.hasAttribute("disabled"))
        : [];
    const first = focusables()[0];
    (first || sheet)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const list = focusables();
      if (!list.length) return;
      const firstEl = list[0];
      const lastEl = list[list.length - 1];
      if (event.shiftKey && document.activeElement === firstEl) {
        event.preventDefault();
        lastEl.focus();
      } else if (!event.shiftKey && document.activeElement === lastEl) {
        event.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const fallback = t("chart.people.personFallback");

  return createPortal(
    <>
      <div
        className="soul-connect-dim"
        data-testid="soul-connect-backdrop"
        onClick={onClose}
      />
      <div
        ref={sheetRef}
        className="soul-connect-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-testid="soul-connect-sheet"
      >
        <div
          className="soul-connect-grab"
          data-testid="soul-connect-grab"
          onTouchStart={(event) => {
            grabStartY.current = event.touches[0]?.clientY ?? null;
          }}
          onTouchEnd={(event) => {
            const start = grabStartY.current;
            grabStartY.current = null;
            const end = event.changedTouches[0]?.clientY;
            if (start != null && end != null && end - start > 48) onClose();
          }}
        />
        <h2 id={titleId}>{t("soul.sheet.title")}</h2>
        <p className="soul-connect-lead">{t("soul.sheet.lead")}</p>
        <p className="soul-connect-withyou">{t("soul.sheet.withYou")}</p>
        <div
          className="soul-connect-list"
          data-testid="soul-friend-select"
          role="listbox"
          aria-label={t("soul.sheet.title")}
        >
          {personOptions.map((row) => {
            const name = soulPersonDisplayName(row.label, fallback);
            const meta = quietTypeProfile(row.type, row.profile);
            const selected = row.id === selectedId;
            const initial = (name.trim()[0] || fallback[0] || "P").toUpperCase();
            return (
              <button
                key={row.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`soul-connect-row${selected ? " is-sel" : ""}`}
                data-testid={`soul-connect-person-${row.id}`}
                onClick={() => {
                  if (!selected) onSelect(row.id);
                  onClose();
                }}
              >
                <span className="soul-connect-av" aria-hidden>
                  {initial}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="soul-connect-nm">
                    {name}
                    {row.role === "partner" ? (
                      <span className="soul-pair-chip" style={{ marginLeft: 4 }}>
                        {t("chart.people.partnerRole")}
                      </span>
                    ) : null}
                  </span>
                  {meta ? <span className="soul-connect-meta" style={{ display: "block" }}>{meta}</span> : null}
                </span>
                {selected ? (
                  <span className="soul-connect-check" aria-hidden>
                    ✓
                  </span>
                ) : null}
              </button>
            );
          })}
          {onAddPerson ? (
            <button
              type="button"
              className="soul-connect-add"
              data-testid="soul-add-person"
              onClick={() => {
                onClose();
                onAddPerson();
              }}
            >
              <span className="soul-connect-av" aria-hidden>
                +
              </span>
              <span>
                {t("soul.chrome.addPerson")}
                <small>{t("soul.sheet.addHint")}</small>
              </span>
            </button>
          ) : (
            <Link
              href="/profile?new=person#people-form"
              className="soul-connect-add"
              data-testid="soul-add-person"
              onClick={onClose}
            >
              <span className="soul-connect-av" aria-hidden>
                +
              </span>
              <span>
                {t("soul.chrome.addPerson")}
                <small>{t("soul.sheet.addHint")}</small>
              </span>
            </Link>
          )}
        </div>
      </div>
    </>,
    document.body,
  );
}

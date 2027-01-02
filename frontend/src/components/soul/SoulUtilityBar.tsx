"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Compass, Link2, Plus, Users } from "lucide-react";
import type { SavedChartRow } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { triggerHaptic } from "@/lib/haptics";
import {
  MAX_RECENT_SWITCHER_PEOPLE,
  partitionChartQuickSwitchRows,
} from "@/lib/chartRecentPeople";
import { quietTypeProfile, soulPersonDisplayName } from "@/lib/soulPairNames";
import "./soul-nav.css";

type Props = {
  personOptions: SavedChartRow[];
  selectedId: number | null;
  recentIds: number[];
  viewMode: "connections" | "compass";
  onSelectPerson: (id: number) => void;
  onChangeViewMode: (next: "connections" | "compass") => void;
  onAddPerson?: () => void;
  onInvite?: () => void;
};

/**
 * Unified sticky utility bar under the frosted capsule nav:
 * left shows up to 3 recent saved people + expandable overflow menu (or quiet + Add),
 * right switches cleanly between Reading and Energy Compass.
 */
export default function SoulUtilityBar({
  personOptions,
  selectedId,
  recentIds,
  viewMode,
  onSelectPerson,
  onChangeViewMode,
  onAddPerson,
  onInvite,
}: Props) {
  const { t, locale } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuWrapRef = useRef<HTMLDivElement>(null);
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const fallback = t("chart.people.personFallback");

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const rootStyle = document.documentElement.style;
    const publish = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) rootStyle.setProperty("--soul-utility-bar-h", `${Math.ceil(h)}px`);
    };
    publish();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(publish) : null;
    ro?.observe(el);
    window.addEventListener("resize", publish);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", publish);
      rootStyle.removeProperty("--soul-utility-bar-h");
    };
  }, []);

  const { visible, overflow } = useMemo(
    () =>
      partitionChartQuickSwitchRows({
        rows: personOptions,
        recentIds,
        activeId: selectedId,
        maxVisible: MAX_RECENT_SWITCHER_PEOPLE,
      }),
    [personOptions, recentIds, selectedId],
  );

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        moreBtnRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!menuWrapRef.current) return;
      if (!menuWrapRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [menuOpen]);

  return (
    <div ref={rootRef} className="soul-utility-bar" data-testid="soul-utility-bar">
      <div className="flex items-center justify-between gap-1 sm:gap-2">
        <div
          ref={menuWrapRef}
          className="relative flex min-w-0 flex-1 items-center gap-1 sm:gap-1.5"
        >
          {visible.length > 0 ? (
            <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
              {visible.map((row) => {
                const name = soulPersonDisplayName(row.label, fallback);
                const isActive = row.id === selectedId;
                const isPartner = row.role === "partner";
                return (
                  <button
                    key={row.id}
                    type="button"
                    data-testid={`soul-recent-person-${row.id}`}
                    aria-pressed={isActive}
                    onClick={() => {
                      void triggerHaptic("light");
                      setMenuOpen(false);
                      if (row.id !== selectedId) {
                        onSelectPerson(row.id);
                      } else if (viewMode === "compass") {
                        onChangeViewMode("connections");
                      } else if (typeof window !== "undefined" && window.scrollY > 120) {
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }
                    }}
                    className={[
                      "soul-recent-chip min-w-0 shrink",
                      isActive ? "is-active" : "",
                      isActive && isPartner ? "is-partner" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <span className="truncate">{name}</span>
                    {isPartner ? <span className="shrink-0" aria-hidden>♡</span> : null}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="truncate text-xs font-medium text-fg-secondary">
              {t("soul.compass.origin")}
            </span>
          )}

          {overflow.length > 0 ? (
            <button
              ref={moreBtnRef}
              type="button"
              data-testid="soul-more-people"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={t("soul.nav.morePeopleAria", { n: overflow.length })}
              onClick={() => {
                void triggerHaptic("light");
                setMenuOpen((prev) => !prev);
              }}
              className="soul-recent-chip is-icon shrink-0"
            >
              <span className="tabular-nums">+{overflow.length}</span>
              <ChevronDown
                aria-hidden
                className={`h-3.5 w-3.5 transition-transform ${menuOpen ? "rotate-180" : ""}`}
              />
            </button>
          ) : onAddPerson ? (
            <button
              type="button"
              data-testid="soul-utility-add-person"
              aria-label={t("soul.chrome.addPerson")}
              onClick={() => {
                void triggerHaptic("light");
                onAddPerson();
              }}
              className="soul-recent-chip is-icon shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
            </button>
          ) : (
            <Link
              href="/profile?new=person#people-form"
              data-testid="soul-utility-add-person"
              aria-label={t("soul.chrome.addPerson")}
              className="soul-recent-chip is-icon shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
            </Link>
          )}

          {onInvite ? (
            <button
              type="button"
              data-testid="soul-utility-invite"
              aria-label={t("soulLink.inviteAction")}
              title={t("soulLink.inviteAction")}
              onClick={() => {
                void triggerHaptic("light");
                setMenuOpen(false);
                onInvite();
              }}
              className="soul-recent-chip is-icon shrink-0"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden />
            </button>
          ) : null}

          {menuOpen && overflow.length > 0 ? (
            <div
              className="soul-more-dropdown soul-p1-enter"
              role="menu"
              aria-label={t("soul.nav.morePeopleTitle")}
              data-testid="soul-more-people-menu"
            >
              <p className="px-2.5 pb-1 pt-1 type-caption font-medium text-fg-muted">
                {t("soul.nav.morePeopleTitle")}
              </p>
              <div className="max-h-64 overflow-y-auto">
                {overflow.map((row) => {
                  const name = soulPersonDisplayName(row.label, fallback);
                  const meta = quietTypeProfile(row.type, row.profile, locale);
                  const initial = (name.trim()[0] || fallback[0] || "P").toUpperCase();
                  const isPartner = row.role === "partner";
                  const isActive = row.id === selectedId;
                  return (
                    <button
                      key={row.id}
                      type="button"
                      role="menuitem"
                      data-testid={`soul-more-person-${row.id}`}
                      onClick={() => {
                        void triggerHaptic("light");
                        setMenuOpen(false);
                        if (row.id !== selectedId) {
                          onSelectPerson(row.id);
                        } else if (viewMode === "compass") {
                          onChangeViewMode("connections");
                        } else if (typeof window !== "undefined" && window.scrollY > 120) {
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }
                      }}
                      className={`soul-more-row${isActive ? " is-active" : ""}`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="soul-more-avatar" aria-hidden>
                          {initial}
                        </span>
                        <span className="truncate font-medium">
                          {name}
                          {isPartner ? " ♡" : ""}
                        </span>
                      </span>
                      {meta ? (
                        <span className="shrink-0 text-xs text-fg-muted">{meta}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <div className="my-1 border-t border-border" />
              {onInvite ? (
                <button
                  type="button"
                  data-testid="soul-utility-menu-invite"
                  onClick={() => {
                    setMenuOpen(false);
                    onInvite();
                  }}
                  className="flex min-h-10 w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-fg hover:bg-sunken"
                >
                  <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>{t("soulLink.inviteAction")}</span>
                </button>
              ) : null}
              {onAddPerson ? (
                <button
                  type="button"
                  data-testid="soul-utility-add-person"
                  onClick={() => {
                    setMenuOpen(false);
                    onAddPerson();
                  }}
                  className="flex min-h-10 w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-growth hover:bg-sunken"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>{t("soul.chrome.addPerson")}</span>
                </button>
              ) : (
                <Link
                  href="/profile?new=person#people-form"
                  data-testid="soul-utility-add-person"
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-10 items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-growth hover:bg-sunken"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span>{t("soul.chrome.addPersonOnChart")}</span>
                </Link>
              )}
            </div>
          ) : null}
        </div>

        <div
          className="soul-view-toggle shrink-0"
          role="group"
          aria-label={t("soul.view.toggleAria")}
          data-testid="soul-view-toggle"
        >
          <button
            type="button"
            aria-pressed={viewMode === "connections"}
            data-testid="soul-tab-connections"
            onClick={() => {
              if (viewMode !== "connections") {
                void triggerHaptic("light");
                setMenuOpen(false);
                onChangeViewMode("connections");
              }
            }}
            className={`soul-view-toggle-btn${viewMode === "connections" ? " is-active" : ""}`}
          >
            <Users className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="sm:hidden">{t("soul.view.readShort")}</span>
            <span className="hidden sm:inline">{t("soul.view.connections")}</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "compass"}
            data-testid="soul-tab-compass"
            onClick={() => {
              if (viewMode !== "compass") {
                void triggerHaptic("light");
                setMenuOpen(false);
                onChangeViewMode("compass");
              }
            }}
            className={`soul-view-toggle-btn${viewMode === "compass" ? " is-active" : ""}`}
          >
            <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="sm:hidden">{t("soul.view.mapShort")}</span>
            <span className="hidden sm:inline">{t("soul.view.compass")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

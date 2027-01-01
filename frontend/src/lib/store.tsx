"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, clearAllApiCaches, isApiError, SavedChartRow, User } from "./api";
import {
  clearSession,
  hydrateNativeSession,
  readSessionToken,
  readSessionUserId,
  syncSessionPresenceCookie,
  writeSessionUserId,
} from "./session";
import { isAdminUser } from "./admin";
import { I18nProvider } from "./i18n";
import {
  detectDeviceTimezone,
  needsPreferredTimezoneSync,
  syncDeviceTimezoneForUser,
} from "./deviceTimezone";
import { useDeviceTimezoneSync } from "./useDeviceTimezoneSync";
import { cancelMorningReminderForSignOut } from "./morningReminder";
import { clearProtocolStackCaches } from "./protocolStackCache";

function purgeUserLocalCaches() {
  clearProtocolStackCaches();
  if (typeof window === "undefined") return;
  const prefixes = [
    "hd-biohack:protocol-done:v1:",
    "hd-biohack:protocol-done:v2:",
    "hd-biohack:protocol-completions:",
    "hd-biohack:pending-completions:",
    "hd-biohack:protocol-leads:",
    "hd-biohack:protocol-dial:",
  ];
  try {
    const doomed: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && prefixes.some((p) => key.startsWith(p))) doomed.push(key);
    }
    for (const key of doomed) localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export type NatalChartSummary = {
  id: number;
  label?: string;
  birth_city: string;
  birth_date?: string;
  birth_time?: string;
  time_unknown?: boolean;
  timezone?: string | null;
  /** Present when known; friends must not drive Today / Protocols sticky. */
  slot_kind?: "self" | "friend" | string;
  role?: "self" | "person" | "partner" | string;
};

type AppState = {
  users: User[];
  user: User | null;
  usersLoading: boolean;
  usersError: string | null;
  setUserId: (id: number) => void;
  /** Prefer after login: seed store with API UserOut (incl. is_admin) before/with list refresh. */
  setSessionUser: (user: User) => void;
  enforcePaywall: boolean;
  setEnforcePaywall: (v: boolean) => void;
  previewAsFree: boolean;
  setPreviewAsFree: (v: boolean) => void;
  natalChartId: number | null;
  natalChart: NatalChartSummary | null;
  natalBindingLoading: boolean;
  setNatalChartId: (id: number | null) => void;
  setNatalChart: (chart: NatalChartSummary | null) => void;
  refreshUsers: () => Promise<User[]>;
  /** Patch a user in the store without clearing natal / session (e.g. after tier change). */
  mergeUser: (incoming: User) => void;
  ensureUser: () => Promise<User>;
  biohackingUnlocked: boolean;
  /** True after first users+session resolve (null user = signed out). */
  sessionReady: boolean;
  signOut: () => void;
};

const Ctx = createContext<AppState | null>(null);

function hydrateAdminFlag(u: User): User {
  if (typeof u.is_admin === "boolean") return u;
  // Older APIs omit is_admin — derive only from optional env allowlist.
  if (isAdminUser(u)) return { ...u, is_admin: true };
  return { ...u, is_admin: false };
}


function isSelfChartRow(row: SavedChartRow): boolean {
  return row.slot_kind !== "friend";
}

function summaryFromRow(row: SavedChartRow): NatalChartSummary {
  return {
    id: row.id,
    label: row.label || "Me",
    birth_city: row.birth_city || "",
    birth_date: row.birth_date,
    birth_time: row.birth_time,
    time_unknown: row.time_unknown === true,
    timezone: row.timezone ?? null,
    slot_kind: row.slot_kind,
    role: row.role,
  };
}

/** Prefer sticky only when it is self; else any self; never bind a friend as natal. */
function pickSelfNatalRow(rows: SavedChartRow[], stickyId: number | null): SavedChartRow | null {
  if (stickyId != null) {
    const match = rows.find((r) => r.id === stickyId);
    if (match && isSelfChartRow(match)) return match;
  }
  return rows.find((r) => isSelfChartRow(r)) ?? null;
}

function selectedKey(userId: number) {
  return `hd-biohack:selected-chart:${userId}`;
}

function readSelectedId(userId: number): number | null {
  try {
    const raw = localStorage.getItem(selectedKey(userId));
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function writeSelectedId(userId: number, id: number | null) {
  try {
    if (id == null) localStorage.removeItem(selectedKey(userId));
    else localStorage.setItem(selectedKey(userId), String(id));
  } catch {
    /* ignore */
  }
}

/** Human-readable overlay label: city · date (#id). */
export function formatNatalOverlayLabel(chart: NatalChartSummary | null | undefined): string {
  if (!chart) return "";
  const who = chart.label?.trim();
  const city = chart.birth_city?.trim();
  const date = chart.birth_date?.trim();
  const parts: string[] = [];
  if (who) parts.push(who);
  if (city) parts.push(city);
  if (date) parts.push(date);
  if (parts.length) return `${parts.join(" · ")} (#${chart.id})`;
  return `natal chart #${chart.id}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState<number | null>(null);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [enforcePaywall, setEnforcePaywall] = useState(
    process.env.NEXT_PUBLIC_ENFORCE_PAYWALL === "true"
  );
  const [previewAsFree, setPreviewAsFree] = useState(false);
  const [natalChart, setNatalChart] = useState<NatalChartSummary | null>(null);
  // Start true so /transits and /biohack never flash the empty-natal CTA before first bind.
  const [natalBindingLoading, setNatalBindingLoading] = useState(true);
  /** Bumps on sign-out so an in-flight refreshUsers cannot write the old user back. */
  const refreshGenRef = useRef(0);
  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  const natalChartId = natalChart?.id ?? null;

  const setNatalChartId = useCallback((id: number | null) => {
    if (id == null) {
      setNatalChart(null);
      return;
    }
    setNatalChart((prev) => (prev?.id === id ? prev : { id, birth_city: "" }));
  }, []);

  const refreshUsers = useCallback(async () => {
    const gen = refreshGenRef.current;
    setUsersLoading(true);
    setUsersError(null);
    try {
      await hydrateNativeSession();
      const token = readSessionToken();
      if (!token) {
        if (gen !== refreshGenRef.current) return [] as User[];
        setUsers([]);
        writeSessionUserId(null);
        setUserId(null);
        return [] as User[];
      }
      const me = hydrateAdminFlag(await api.me());
      if (gen !== refreshGenRef.current) return [] as User[];
      // Sync device TZ before first exposing the user so Today / Protocols
      // do not paint against a stale or Hong Kong fallback.
      // When the zone already matches, charts can start during that no-op.
      // A real timezone PATCH still finishes before the user is exposed.
      if (!needsPreferredTimezoneSync(detectDeviceTimezone(), me.preferred_timezone)) {
        void api.charts(me.id);
      }
      const synced = await syncDeviceTimezoneForUser(me, {
        patch: api.patchUserSettings,
      });
      if (gen !== refreshGenRef.current) return [] as User[];
      const current = hydrateAdminFlag(synced.user);
      setUsers([current]);
      writeSessionUserId(current.id);
      setUserId(current.id);
      // Do not block initial mount on the admin user list fetch.
      if (current.is_admin) {
        void api
          .users()
          .then((rawList) => {
            if (gen !== refreshGenRef.current) return;
            const list = rawList.map(hydrateAdminFlag);
            if (list.length) {
              const withTz = list.map((u) =>
                u.id === current.id
                  ? { ...u, preferred_timezone: current.preferred_timezone }
                  : u
              );
              setUsers(withTz);
            }
          })
          .catch(() => {
            /* keep [current] */
          });
      }
      return [current];
    } catch (e) {
      if (gen !== refreshGenRef.current) return [] as User[];
      const status = isApiError(e) ? e.status : 0;
      if (status === 401 || status === 403) {
        clearAllApiCaches();
        clearSession();
        setUsers([]);
        setUserId(null);
      } else {
        const sessionId = readSessionUserId();
        if (sessionId != null && readSessionToken()) {
          setUserId((prev) => prev ?? sessionId);
        } else {
          clearSession();
          setUsers([]);
          setUserId(null);
        }
      }
      setUsersError(e instanceof Error ? e.message : "Failed to load session");
      return [] as User[];
    } finally {
      if (gen === refreshGenRef.current) {
        setUsersLoading(false);
      }
    }
  }, []);

  const ensureUser = useCallback(async () => {
    let list = users;
    if (!list.length) {
      list = await refreshUsers();
    }
    const sessionId = readSessionUserId();
    const current =
      list.find((u) => u.id === userId) ||
      (sessionId != null ? list.find((u) => u.id === sessionId) : undefined);
    if (current) {
      writeSessionUserId(current.id);
      setUserId(current.id);
      return current;
    }
    throw new Error("Not signed in: go to /login");
  }, [users, userId, refreshUsers]);

  useEffect(() => {
    syncSessionPresenceCookie();
    refreshUsers().catch(console.error);
  }, [refreshUsers]);

  const user = useMemo(() => {
    if (userId == null) return null;
    if (!users.length) return null;
    return users.find((u) => u.id === userId) || null;
  }, [users, userId]);

  const sessionReady = !usersLoading;

  const mergeUser = useCallback((incoming: User) => {
    const u = hydrateAdminFlag(incoming);
    setUsers((prev) => {
      const others = prev.filter((x) => x.id !== u.id);
      return [...others, u];
    });
  }, []);

  useDeviceTimezoneSync({ sessionReady, user, mergeUser });

  // While users are still resolving, keep binding-loading so pages never flash the empty CTA.
  useEffect(() => {
    if (user) return;
    setNatalChart(null);
    setNatalBindingLoading(usersLoading);
  }, [user, usersLoading]);

  const activeUserId = user?.id ?? null;

  // Auto-attach preferred **self** natal (localStorage sticky only if self). Never bind a friend.
  useEffect(() => {
    let cancelled = false;
    if (activeUserId == null) return;
    setNatalChart(null);
    setNatalBindingLoading(true);
    api
      .charts(activeUserId)
      .then((rows) => {
        if (cancelled) return;
        if (!rows.length) {
          setNatalChart(null);
          writeSelectedId(activeUserId, null);
          return;
        }
        const sticky = readSelectedId(activeUserId);
        const row = pickSelfNatalRow(rows, sticky);
        if (row) {
          setNatalChart(summaryFromRow(row));
          writeSelectedId(activeUserId, row.id);
        } else {
          // Friends may exist, but Today/Protocols sticky stays empty until You is saved.
          setNatalChart(null);
          writeSelectedId(activeUserId, null);
        }
      })
      .catch(() => {
        if (!cancelled) setNatalChart(null);
      })
      .finally(() => {
        if (!cancelled) setNatalBindingLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeUserId]);

  // Persist selected chart id for Protocols / Today across reloads.
  useEffect(() => {
    if (!user?.id) return;
    writeSelectedId(user.id, natalChart?.id ?? null);
  }, [user?.id, natalChart?.id]);

  // Tier truth: Free stays gated even when NEXT_PUBLIC_ENFORCE_PAYWALL is soft-false.
  // Dev "Preview as Free" still forces the locked Protocols path for Pro accounts.
  const biohackingUnlocked = useMemo(() => {
    if (previewAsFree) return false;
    if (user?.biohacking_unlocked === true) return true;
    if (user?.biohacking_unlocked === false) {
      return Boolean(user?.biohacking_enabled || user?.subscription_tier === "biohacker_pro");
    }
    return Boolean(user?.biohacking_enabled || user?.subscription_tier === "biohacker_pro");
  }, [previewAsFree, user]);

  const handleSetUserId = useCallback((id: number) => {
    // Clear synchronously so the next paint never shows the previous user's natal or cached data.
    if (userIdRef.current !== id) {
      clearAllApiCaches();
      clearProtocolStackCaches();
    }
    setNatalChart(null);
    setNatalBindingLoading(true);
    writeSessionUserId(id);
    setUserId(id);
  }, []);

  const handleSetSessionUser = useCallback((incoming: User) => {
    const u = hydrateAdminFlag(incoming);
    refreshGenRef.current += 1;
    setUsersLoading(false);
    setUsersError(null);
    // Language and name saves call this for the same account. Clearing
    // the chart here left Today, Chart, and Protocols on the loading
    // line, because the bind effect only reruns when the id changes.
    if (userIdRef.current !== u.id) {
      clearAllApiCaches();
      clearProtocolStackCaches();
      setNatalChart(null);
      setNatalBindingLoading(true);
    }
    writeSessionUserId(u.id);
    setUsers((prev) => {
      const others = prev.filter((x) => x.id !== u.id);
      return [...others, u];
    });
    setUserId(u.id);
  }, []);

  const signOut = useCallback(() => {
    void cancelMorningReminderForSignOut();
    clearAllApiCaches();
    purgeUserLocalCaches();
    const token = readSessionToken();
    if (token) {
      void api.logout().catch(() => undefined);
    }
    refreshGenRef.current += 1;
    clearSession();
    setNatalChart(null);
    setNatalBindingLoading(false);
    setUserId(null);
    setUsers([]);
    setUsersLoading(false);
  }, []);

  const ctxValue = useMemo<AppState>(
    () => ({
      users,
      user,
      usersLoading,
      usersError,
      setUserId: handleSetUserId,
      setSessionUser: handleSetSessionUser,
      sessionReady,
      signOut,
      enforcePaywall,
      setEnforcePaywall,
      previewAsFree,
      setPreviewAsFree,
      natalChartId,
      natalChart,
      natalBindingLoading,
      setNatalChartId,
      setNatalChart,
      refreshUsers,
      mergeUser,
      ensureUser,
      biohackingUnlocked,
    }),
    [
      users,
      user,
      usersLoading,
      usersError,
      handleSetUserId,
      handleSetSessionUser,
      sessionReady,
      signOut,
      enforcePaywall,
      previewAsFree,
      natalChartId,
      natalChart,
      natalBindingLoading,
      setNatalChartId,
      refreshUsers,
      mergeUser,
      ensureUser,
      biohackingUnlocked,
    ],
  );

  return (
    <Ctx.Provider value={ctxValue}>
      <I18nProvider accountLocale={user?.preferred_locale ?? null}>{children}</I18nProvider>
    </Ctx.Provider>
  );
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside provider");
  return v;
}

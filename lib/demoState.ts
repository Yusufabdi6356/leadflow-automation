"use client";

import { useSyncExternalStore } from "react";
import { normalizeEmail } from "./pipeline/dedupe";
import type { ClientLedger, RunResult } from "./store";
import type { Execution, NotificationEntry, SheetRow } from "./types";

/**
 * The runs this browser made, kept in localStorage. Pages merge them with the
 * seeded runs that every server instance renders, so nothing depends on which
 * instance handled the POST.
 */
export interface LocalState {
  executions: Execution[]; // newest first
  sheet: SheetRow[]; // append order
  notifications: NotificationEntry[]; // newest first
  seen: Record<string, string>; // normalized email -> lead ID
  counts: { leads: number; executions: number };
}

const KEY = "leadflow-demo-v1";
const MAX_KEPT = 100;
const EMPTY: LocalState = { executions: [], sheet: [], notifications: [], seen: {}, counts: { leads: 0, executions: 0 } };

let cachedRaw: string | null | undefined;
let cachedState: LocalState = EMPTY;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): LocalState {
  if (!raw) return EMPTY;
  try {
    const s = JSON.parse(raw) as Partial<LocalState>;
    return {
      executions: Array.isArray(s.executions) ? s.executions : [],
      sheet: Array.isArray(s.sheet) ? s.sheet : [],
      notifications: Array.isArray(s.notifications) ? s.notifications : [],
      seen: s.seen && typeof s.seen === "object" ? s.seen : {},
      counts: {
        leads: Number(s.counts?.leads) || 0,
        executions: Number(s.counts?.executions) || 0,
      },
    };
  } catch {
    return EMPTY;
  }
}

function snapshot(): LocalState {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedState = parse(raw);
  }
  return cachedState;
}

function write(state: LocalState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: keep the in-memory copy for this page view.
    cachedRaw = undefined;
    cachedState = state;
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** `null` until the page has hydrated, so server HTML and first client render match. */
export function useLocalState(): LocalState | null {
  return useSyncExternalStore<LocalState | null>(subscribe, snapshot, () => null);
}

export function getLedger(): ClientLedger {
  const s = snapshot();
  return { seen: s.seen, leads: s.counts.leads, executions: s.counts.executions };
}

export function recordRun(run: RunResult) {
  const s = snapshot();
  const next: LocalState = {
    executions: [run.execution, ...s.executions.filter((e) => e.id !== run.execution.id)].slice(0, MAX_KEPT),
    sheet: run.row ? [...s.sheet, run.row].slice(-MAX_KEPT) : s.sheet,
    notifications: run.notification ? [run.notification, ...s.notifications].slice(0, MAX_KEPT) : s.notifications,
    seen: run.row ? { ...s.seen, [normalizeEmail(run.row.email)]: run.row.leadId } : s.seen,
    counts: {
      leads: Math.max(s.counts.leads, run.row ? Number(run.row.leadId.slice(3)) : 0, run.execution.leadId ? Number(run.execution.leadId.slice(3)) : 0),
      executions: Math.max(s.counts.executions, run.execution.id),
    },
  };
  write(next);
}

export function clearLocalState() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  cachedRaw = undefined;
  cachedState = EMPTY;
  listeners.forEach((l) => l());
}

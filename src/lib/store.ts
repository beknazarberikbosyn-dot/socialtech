// Local-first storage. Everything lives on the device (localStorage) so the app
// works in a school with no internet. Answers also go to an outbox that is
// flushed to /api/sync when the connection returns.

import { useSyncExternalStore } from "react";
import type { Lang } from "../data/graph";

export type Goal = "ent" | "literacy" | "review";

export type Profile = {
  name: string;
  grade: number;
  goal: Goal;
  targetScore: number;
  examDate: string; // ISO date
  school: string;
  createdAt: string;
};

export type AnswerLog = {
  id: string;
  taskId: string;
  topicId: string;
  correct: boolean;
  hintsUsed: number;
  at: string;
  synced: boolean;
};

export type Wellbeing = { date: string; value: 1 | 2 | 3 | 4 | 5 };

export type DiagnosticResult = {
  at: string;
  rootGaps: string[];
  chains: string[][];
  asked: number;
};

export type CustomTask = {
  id: string;
  topicId: string;
  text: string;
  answer: number;
  hint: string;
};

export type State = {
  lang: Lang;
  profile: Profile | null;
  theta: Record<string, number>;
  answers: AnswerLog[];
  wellbeing: Wellbeing[];
  diagnostic: DiagnosticResult | null;
  customTasks: CustomTask[];
  closedGaps: string[];
};

const KEY = "kopir:v1";

const initial: State = {
  lang: "ru",
  profile: null,
  theta: {},
  answers: [],
  wellbeing: [],
  diagnostic: null,
  customTasks: [],
  closedGaps: [],
};

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...initial, ...JSON.parse(raw) } : initial;
  } catch {
    return initial;
  }
}

let state: State = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked — app keeps working in memory */
  }
}

export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const next = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...next };
  persist();
  listeners.forEach((l) => l());
}

export const getState = () => state;

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => select(state)
  );
}

export function resetAll() {
  state = { ...initial, lang: state.lang };
  persist();
  listeners.forEach((l) => l());
}

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const uid = () => Math.random().toString(36).slice(2, 10);

/** Push unsynced answers to the server. Safe to call any time. */
export async function flushOutbox(): Promise<number> {
  const pending = state.answers.filter((a) => !a.synced);
  if (!pending.length || !navigator.onLine) return 0;
  try {
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ school: state.profile?.school ?? "demo", answers: pending }),
    });
    if (!res.ok) return 0;
    const ids = new Set(pending.map((a) => a.id));
    setState((s) => ({ answers: s.answers.map((a) => (ids.has(a.id) ? { ...a, synced: true } : a)) }));
    return pending.length;
  } catch {
    return 0;
  }
}

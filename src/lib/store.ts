// Local-first storage. Everything lives on the device (localStorage) so the app works in a
// school with no internet. If the student has joined a class, answers also wait in the
// queue (synced: false) until the server confirms them, see lib/sync.ts.

import { useSyncExternalStore } from "react";
import type { Lang, Task } from "../data/graph";
import { isoDay } from "./dates";
import { levelsOf, type Level } from "./evidence";
import type { Assignment, Phase } from "./classroom";
import { masteryPct, updateTheta } from "./mastery";
import { afterCheck, afterPractice, CHECK_PASS, newHistory, type TopicHistory } from "./study";
import type { CustomTask } from "./tasks";

export type { CustomTask };
export type Goal = "ent" | "literacy" | "review";

export type Profile = {
  name: string;
  grade: number;
  goal: Goal;
  targetScore: number;
  examDate: string; // ISO date
  school: string;
  createdAt: string;
  /** minutes a day the student can give */
  minutesPerDay?: number;
};

export type AnswerLog = {
  id: string;
  taskId: string;
  topicId: string;
  correct: boolean;
  hintsUsed: number;
  at: string;
  /** true only after the server confirmed this id */
  synced: boolean;
  /** what was typed; the server checks it again */
  raw?: string;
  /** difficulty of the task */
  d?: number;
  phase?: Phase;
  checkId?: string;
  /** the server refused this answer (e.g. a deleted teacher task): not sent again */
  rejected?: string;
};

export type Wellbeing = { date: string; value: 1 | 2 | 3 | 4 | 5 };

export type DiagnosticResult = {
  at: string;
  /** confirmed: everything below was checked and holds */
  rootGaps: string[];
  /** not confirmed: prerequisites were not checked or are unclear */
  possible: string[];
  status: Record<string, Level>;
  chains: string[][];
  asked: number;
};

export type Membership = { code: string; className: string; studentId: string; token: string; shareWellbeing: boolean; wellbeingSent?: string };
export type TeacherAccess = { code: string; name: string; key: string };

export type State = {
  v: 2;
  lang: Lang;
  profile: Profile | null;
  theta: Record<string, number>;
  answers: AnswerLog[];
  history: Record<string, TopicHistory>;
  wellbeing: Wellbeing[];
  diagnostic: DiagnosticResult | null;
  customTasks: CustomTask[];
  /** root gaps confirmed as closed by a control test */
  closedGaps: string[];
  membership: Membership | null;
  assignments: Assignment[];
  classClosed: number | null;
  teacher: TeacherAccess | null;
};

const KEY = "kopir:v1";

const initial: State = {
  v: 2,
  lang: "ru",
  profile: null,
  theta: {},
  answers: [],
  history: {},
  wellbeing: [],
  diagnostic: null,
  customTasks: [],
  closedGaps: [],
  membership: null,
  assignments: [],
  classClosed: null,
  teacher: null,
};

/** Version 1 marked gaps as closed and answers as sent without checking either. */
export function migrate(raw: Partial<State>): State {
  const s = { ...initial, ...raw };
  if (raw.v === 2) return s;
  return {
    ...s,
    v: 2,
    closedGaps: [],
    answers: s.answers.map((a) => ({ ...a, synced: false })),
    diagnostic: s.diagnostic ? { ...s.diagnostic, rootGaps: [], possible: s.diagnostic.rootGaps ?? [], status: {} } : null,
  };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? migrate(JSON.parse(raw) as Partial<State>) : initial;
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
  state = { ...initial, lang: state.lang, teacher: state.teacher };
  persist();
  listeners.forEach((l) => l());
}

export const todayISO = () => isoDay(new Date());

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// ── recording answers ─────────────────────────────────────────
let answersRef: AnswerLog[] | null = null;
let levelsRef: Record<string, Level> = {};
/** State of every topic, recomputed only when the answers change. */
export function currentLevels(s: State = state): Record<string, Level> {
  if (s.answers !== answersRef) {
    answersRef = s.answers;
    levelsRef = levelsOf(s.answers);
  }
  return levelsRef;
}
export const useLevels = () => useStore((s) => currentLevels(s));

export type AnswerInput = { task: Task; correct: boolean; raw: string; hintsUsed: number; phase: Phase; checkId?: string };

/** The next state after one answer. Pure, so it can be tested without a browser. */
export function withAnswer(s: State, x: AnswerInput, now = new Date()): Partial<State> {
  const { task, correct } = x;
  const topicId = task.topicId;
  const theta = updateTheta(s.theta[topicId] ?? 0, task.difficulty, correct, x.hintsUsed);
  const answers: AnswerLog[] = [
    ...s.answers,
    { id: uid(), taskId: task.id, topicId, correct, raw: x.raw, d: task.difficulty, hintsUsed: x.hintsUsed, phase: x.phase, checkId: x.checkId, at: now.toISOString(), synced: false },
  ];
  const patch: Partial<State> = { answers, theta: { ...s.theta, [topicId]: theta } };
  if (x.phase === "practice") {
    const today = isoDay(now);
    const mine = answers.filter((a) => a.topicId === topicId && a.phase === "practice" && isoDay(new Date(a.at)) === today);
    const done = new Set(mine.map((a) => a.taskId));
    const right = new Set(mine.filter((a) => a.correct).map((a) => a.taskId));
    const h = afterPractice(s.history[topicId] ?? newHistory(topicId), { today, done: done.size, right: right.size, level: levelsOf(answers)[topicId], mastery: masteryPct(theta) });
    patch.history = { ...s.history, [topicId]: h };
  }
  return patch;
}

/** The next state after a finished control or delayed test. */
export function withCheck(s: State, topicId: string, right: number, now = new Date()): Partial<State> {
  const ok = right >= CHECK_PASS;
  const h = afterCheck(s.history[topicId] ?? newHistory(topicId), ok, isoDay(now));
  const rest = s.closedGaps.filter((t) => t !== topicId);
  return { history: { ...s.history, [topicId]: { ...h, mastery: masteryPct(s.theta[topicId] ?? 0) } }, closedGaps: ok ? [...rest, topicId] : rest };
}
